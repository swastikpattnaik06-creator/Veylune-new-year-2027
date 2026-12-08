
const crypto = require("crypto");

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SECRET_KEY = process.env.SUPABASE_SECRET_KEY;

// =====================================
// VEYLUNE MUSIC STORAGE SETTINGS
// =====================================

const BUCKET_NAME = "veylune-music-2027";
const MAX_FILE_SIZE = 25 * 1024 * 1024; // 25 MB

const headers = {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
};

// =====================================
// RESPONSE HELPER
// =====================================

function response(statusCode, data) {
    return {
        statusCode,
        headers,
        body: JSON.stringify(data)
    };
}

// =====================================
// READ SUPABASE RESPONSE
// =====================================

async function readResponse(res) {
    const text = await res.text();

    if (!text) {
        return {};
    }

    try {
        return JSON.parse(text);
    } catch {
        return {
            error: text || `Unexpected response. HTTP ${res.status}`
        };
    }
}

// =====================================
// SUPABASE REQUEST
// =====================================

async function supabaseRequest(url, options = {}) {
    return fetch(url, {
        ...options,
        headers: {
            apikey: SUPABASE_SECRET_KEY,
            "Content-Type": "application/json",
            ...options.headers
        }
    });
}

// =====================================
// MAIN NETLIFY FUNCTION
// =====================================

exports.handler = async (event) => {

    if (event.httpMethod === "OPTIONS") {
        return {
            statusCode: 200,
            headers,
            body: ""
        };
    }

    if (event.httpMethod !== "POST") {
        return response(405, {
            error: "Method not allowed."
        });
    }

    if (!SUPABASE_URL || !SUPABASE_SECRET_KEY) {
        return response(500, {
            error: "Supabase environment variables are missing."
        });
    }

    try {

        const body = event.body
            ? JSON.parse(event.body)
            : {};

        const action = body.action;

        // =====================================
        // 1. CREATE SIGNED MUSIC UPLOAD URL
        // =====================================

        if (action === "create-upload") {

            const { fileName, contentType, fileSize } = body;

            if (
                !fileName ||
                !contentType ||
                typeof fileSize !== "number" ||
                fileSize <= 0
            ) {
                return response(400, {
                    error: "Missing or invalid file information."
                });
            }

            if (!contentType.startsWith("audio/")) {
                return response(400, {
                    error: "Please upload an audio file."
                });
            }

            if (fileSize > MAX_FILE_SIZE) {
                return response(400, {
                    error: "Audio file must be 25 MB or smaller."
                });
            }

            const extension = fileName
                .split(".")
                .pop()
                .toLowerCase()
                .replace(/[^a-z0-9]/g, "");

            if (!extension || extension.length > 8) {
                return response(400, {
                    error: "Invalid audio file extension."
                });
            }

            const filePath =
                `customer-uploads/${crypto.randomUUID()}.${extension}`;

            const encodedPath = filePath
                .split("/")
                .map(encodeURIComponent)
                .join("/");

            const uploadResponse = await supabaseRequest(
                `${SUPABASE_URL}/storage/v1/object/upload/sign/${BUCKET_NAME}/${encodedPath}`,
                {
                    method: "POST",
                    body: JSON.stringify({})
                }
            );

            const uploadData = await readResponse(uploadResponse);

            if (!uploadResponse.ok || !uploadData.url) {
                return response(500, {
                    error:
                        uploadData.message ||
                        uploadData.error ||
                        "Could not create the signed upload URL."
                });
            }

            // Preserve the signed upload token in the URL.
            const uploadUrl = new URL(
                uploadData.url,
                `${SUPABASE_URL}/storage/v1`
            ).toString();

            const publicUrl =
                `${SUPABASE_URL}/storage/v1/object/public/${BUCKET_NAME}/${encodedPath}`;

            return response(200, {
                success: true,
                uploadUrl,
                publicUrl,
                filePath
            });
        }

        // =====================================
        // 2. SAVE GIFT DETAILS
        // =====================================

        if (action === "create-gift") {

            const {
                sender,
                receiver,
                message,
                musicType,
                musicUrl
            } = body;

            if (
                typeof sender !== "string" ||
                !sender.trim() ||
                typeof receiver !== "string" ||
                !receiver.trim()
            ) {
                return response(400, {
                    error: "Sender and receiver names are required."
                });
            }

            if (!["none", "upload", "url"].includes(musicType)) {
                return response(400, {
                    error: "Invalid music selection."
                });
            }

            if (musicType !== "none" && !musicUrl) {
                return response(400, {
                    error: "Music URL is missing."
                });
            }

            if (musicType !== "none") {
                try {
                    const parsedUrl = new URL(musicUrl);

                    if (
                        !["http:", "https:"].includes(parsedUrl.protocol)
                    ) {
                        throw new Error("Invalid URL protocol.");
                    }
                } catch {
                    return response(400, {
                        error: "Please provide a valid music URL."
                    });
                }
            }

            const insertResponse = await supabaseRequest(
                `${SUPABASE_URL}/rest/v1/gifts`,
                {
                    method: "POST",
                    headers: {
                        Prefer: "return=representation"
                    },
                    body: JSON.stringify({
                        sender_name: sender.trim(),
                        receiver_name: receiver.trim(),
                        message: message || "",
                        music_type: musicType,
                        music_url:
                            musicType === "none" ? null : musicUrl
                    })
                }
            );

            const result = await readResponse(insertResponse);

            if (
                !insertResponse.ok ||
                !Array.isArray(result) ||
                !result.length
            ) {
                return response(500, {
                    error:
                        result.message ||
                        result.error ||
                        "Could not save your gift."
                });
            }

            return response(200, {
                success: true,
                giftId: result[0].id
            });
        }

        // =====================================
        // 3. LOAD A PUBLIC GIFT
        // =====================================

        if (action === "get-gift") {

            const { giftId } = body;

            const validUUID =
                /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

            if (!giftId || !validUUID.test(giftId)) {
                return response(400, {
                    error: "Invalid gift ID."
                });
            }

            const giftResponse = await supabaseRequest(
                `${SUPABASE_URL}/rest/v1/gifts?id=eq.${giftId}&select=id,sender_name,receiver_name,message,music_type,music_url`
            );

            const gifts = await readResponse(giftResponse);

            if (!giftResponse.ok) {
                return response(500, {
                    error:
                        gifts.message ||
                        gifts.error ||
                        "Could not load the gift."
                });
            }

            if (!Array.isArray(gifts) || !gifts.length) {
                return response(404, {
                    error: "Gift not found."
                });
            }

            return response(200, {
                success: true,
                gift: gifts[0]
            });
        }

        // =====================================
        // UNKNOWN ACTION
        // =====================================

        return response(400, {
            error: "Unknown action."
        });

    } catch (error) {

        return response(500, {
            error: "Something went wrong.",
            details: error.message
        });
    }
};
