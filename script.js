
// ==========================================
// VEYLUNE — PERSONALIZED DIGITAL GIFTS 2027
// ==========================================


// ==========================================
// SELECT ELEMENTS
// ==========================================

const giftForm = document.getElementById("giftForm");

const senderInput = document.getElementById("senderName");
const receiverInput = document.getElementById("receiverName");

const messageOptions = document.querySelectorAll(
    'input[name="messageType"]'
);

const customMessageBox = document.getElementById("customMessageBox");
const customMessageInput = document.getElementById("customMessage");

const musicOptions = document.querySelectorAll(
    'input[name="musicType"]'
);

const musicUploadBox = document.getElementById("musicUploadBox");
const musicUrlBox = document.getElementById("musicUrlBox");

const musicFileInput = document.getElementById("musicFile");
const musicUrlInput = document.getElementById("musicUrl");

const previewMusicButton = document.getElementById("previewMusicButton");
const backgroundMusic = document.getElementById("backgroundMusic");

const formError = document.getElementById("formError");
const giftScreen = document.getElementById("surpriseScreen");

const submitButton = giftForm.querySelector(
    'button[type="submit"]'
);

let previewObjectUrl = null;


// ==========================================
// SAFE SERVER RESPONSE READER
// ==========================================

async function readApiResponse(response) {

    const responseText = await response.text();

    if (!responseText.trim()) {

        throw new Error(
            `Server returned an empty response. HTTP ${response.status}. Check your Netlify Function deployment.`
        );

    }

    try {

        return JSON.parse(responseText);

    } catch (error) {

        throw new Error(
            `Server returned an invalid response. HTTP ${response.status}. Check your Netlify Function.`
        );

    }

}


// ==========================================
// API REQUEST
// ==========================================

async function callGiftAPI(payload) {

    const response = await fetch(
        "/.netlify/functions/gifts",
        {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify(payload)
        }
    );

    const data = await readApiResponse(response);

    if (!response.ok) {

        throw new Error(
            data.error || `Request failed. HTTP ${response.status}.`
        );

    }

    return data;

}


// ==========================================
// MESSAGE SELECTION
// ==========================================

messageOptions.forEach(option => {

    option.addEventListener("change", () => {

        const selected = document.querySelector(
            'input[name="messageType"]:checked'
        ).value;

        const isCustom = selected === "custom";

        customMessageBox.classList.toggle(
            "hidden",
            !isCustom
        );

        customMessageInput.required = isCustom;

    });

});


// ==========================================
// MUSIC SELECTION
// ==========================================

function getSelectedMusicType() {

    return document.querySelector(
        'input[name="musicType"]:checked'
    )?.value || "none";

}


// ==========================================
// CLEAR MUSIC PREVIEW
// ==========================================

function clearMusicPreview() {

    backgroundMusic.pause();

    backgroundMusic.removeAttribute("src");

    backgroundMusic.load();

    if (previewObjectUrl) {

        URL.revokeObjectURL(previewObjectUrl);

        previewObjectUrl = null;

    }

    previewMusicButton.textContent = "♫ Preview your music";

}


// ==========================================
// UPDATE MUSIC OPTIONS
// ==========================================

function updateMusicOptions() {

    const type = getSelectedMusicType();

    musicUploadBox.classList.toggle(
        "hidden",
        type !== "upload"
    );

    musicUrlBox.classList.toggle(
        "hidden",
        type !== "url"
    );

    clearMusicPreview();

    previewMusicButton.classList.add("hidden");

    if (type === "upload") {

        musicFileInput.required = true;
        musicUrlInput.required = false;

        previewMusicButton.classList.toggle(
            "hidden",
            !musicFileInput.files.length
        );

    } else if (type === "url") {

        musicFileInput.required = false;
        musicUrlInput.required = true;

        previewMusicButton.classList.toggle(
            "hidden",
            !musicUrlInput.value.trim()
        );

    } else {

        musicFileInput.required = false;
        musicUrlInput.required = false;

    }

}


musicOptions.forEach(option => {

    option.addEventListener("change", updateMusicOptions);

});


// ==========================================
// MUSIC FILE CHANGE
// ==========================================

musicFileInput.addEventListener("change", () => {

    clearMusicPreview();

    const file = musicFileInput.files[0];

    previewMusicButton.classList.toggle(
        "hidden",
        !file
    );

});


// ==========================================
// MUSIC URL CHANGE
// ==========================================

musicUrlInput.addEventListener("input", () => {

    clearMusicPreview();

    previewMusicButton.classList.toggle(
        "hidden",
        !musicUrlInput.value.trim()
    );

});


// ==========================================
// PREPARE MUSIC PREVIEW
// ==========================================

async function prepareMusicPreview() {

    const type = getSelectedMusicType();

    let audioSource = "";

    if (type === "upload") {

        const file = musicFileInput.files[0];

        if (!file) {

            throw new Error(
                "Please select an audio file first."
            );

        }

        if (!file.type.startsWith("audio/")) {

            throw new Error(
                "Please select a valid audio file."
            );

        }

        if (file.size > 10 * 1024 * 1024) {

            throw new Error(
                "Your audio file must be 10 MB or smaller."
            );

        }

        previewObjectUrl = URL.createObjectURL(file);

        audioSource = previewObjectUrl;

    } else if (type === "url") {

        audioSource = musicUrlInput.value.trim();

        if (!audioSource) {

            throw new Error(
                "Please paste your audio URL."
            );

        }

        let parsedUrl;

        try {

            parsedUrl = new URL(audioSource);

        } catch {

            throw new Error(
                "Please enter a valid audio URL."
            );

        }

        if (!["http:", "https:"].includes(parsedUrl.protocol)) {

            throw new Error(
                "Please enter a valid direct audio URL."
            );

        }

    } else {

        throw new Error(
            "Choose a music option first."
        );

    }

    backgroundMusic.pause();

    backgroundMusic.src = audioSource;

    backgroundMusic.load();

}


// ==========================================
// MUSIC PREVIEW BUTTON
// ==========================================

previewMusicButton.addEventListener("click", async () => {

    try {

        if (!backgroundMusic.src) {

            await prepareMusicPreview();

        }

        if (backgroundMusic.paused) {

            await backgroundMusic.play();

            previewMusicButton.textContent =
                "♫ Music is playing — Pause";

        } else {

            backgroundMusic.pause();

            previewMusicButton.textContent =
                "♫ Preview your music";

        }

        formError.textContent = "";

    } catch (error) {

        formError.textContent = error.message;

    }

});


// ==========================================
// UPLOAD MUSIC TO SUPABASE
// ==========================================

async function uploadMusic(file) {

    const uploadData = await callGiftAPI({

        action: "create-upload",

        fileName: file.name,

        contentType: file.type,

        fileSize: file.size

    });


    if (!uploadData.uploadUrl || !uploadData.publicUrl) {

        throw new Error(
            "The server did not return a valid music upload URL."
        );

    }


    const fileUpload = await fetch(
        uploadData.uploadUrl,
        {
            method: "PUT",

            headers: {
                "Content-Type": file.type
            },

            body: file
        }
    );


    if (!fileUpload.ok) {

        const uploadError = await fileUpload.text();

        throw new Error(
            `Music upload failed. HTTP ${fileUpload.status}. ${uploadError.slice(0, 200)}`
        );

    }

    return uploadData.publicUrl;

}


// ==========================================
// SAVE GIFT IN SUPABASE
// ==========================================

async function saveGift(gift) {

    const data = await callGiftAPI({

        action: "create-gift",

        sender: gift.sender,

        receiver: gift.receiver,

        message: gift.message,

        musicType: gift.musicType,

        musicUrl: gift.musicUrl

    });


    if (!data.giftId) {

        throw new Error(
            "The server did not return a gift ID."
        );

    }

    return data.giftId;

}


// ==========================================
// GENERATE PUBLIC GIFT LINK
// ==========================================

function generateGiftLink(giftId) {

    const url = new URL(window.location.href);

    url.search = "";

    url.hash = "";

    url.searchParams.set("gift", giftId);

    return url.href;

}


// ==========================================
// DISPLAY SURPRISE
// ==========================================

function showGift(gift) {

    document.getElementById("displayReceiver").textContent =
        gift.receiver;

    document.getElementById("displaySender").textContent =
        gift.sender;

    document.getElementById("displayMessage").textContent =
        gift.message;


    document.querySelector(".navbar").classList.add("hidden");

    document.querySelector(".hero").classList.add("hidden");

    document.querySelector(".footer").classList.add("hidden");


    giftScreen.classList.remove("hidden");


    const playButton = document.getElementById("playMusicButton");


    if (gift.musicUrl) {

        playButton.classList.remove("hidden");

        playButton.textContent =
            "♫ Play your surprise song";

        backgroundMusic.pause();

        backgroundMusic.src = gift.musicUrl;

        backgroundMusic.load();

    } else {

        playButton.classList.add("hidden");

        clearMusicPreview();

    }

    window.scrollTo(0, 0);

}


// ==========================================
// CREATE GIFT
// ==========================================

giftForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    formError.textContent = "";

    const originalButtonText = submitButton.innerHTML;

    submitButton.disabled = true;


    try {

        // GET NAMES

        const senderName = senderInput.value.trim();

        const receiverName = receiverInput.value.trim();


        if (!senderName || !receiverName) {

            throw new Error(
                "Please enter both names."
            );

        }


        // GET MESSAGE

        const selectedMessage = document.querySelector(
            'input[name="messageType"]:checked'
        ).value;


        let finalMessage;


        if (selectedMessage === "custom") {

            finalMessage = customMessageInput.value.trim();

            if (!finalMessage) {

                throw new Error(
                    "Please write your personal message."
                );

            }

        } else {

            finalMessage =
                "May this new year bring you endless happiness, " +
                "beautiful memories and countless reasons to smile. " +
                "May every new beginning bring something wonderful into your life.";

        }


        // GET MUSIC

        const musicType = getSelectedMusicType();

        let musicUrl = null;


        if (musicType === "upload") {

            const file = musicFileInput.files[0];


            if (!file) {

                throw new Error(
                    "Please select your music file."
                );

            }


            if (!file.type.startsWith("audio/")) {

                throw new Error(
                    "Please select a valid audio file."
                );

            }


            if (file.size > 10 * 1024 * 1024) {

                throw new Error(
                    "Your audio file must be 10 MB or smaller."
                );

            }


            submitButton.textContent =
                "Uploading music...";


            musicUrl = await uploadMusic(file);


        } else if (musicType === "url") {

            musicUrl = musicUrlInput.value.trim();


            if (!musicUrl) {

                throw new Error(
                    "Please enter your audio URL."
                );

            }


            let parsedUrl;

            try {

                parsedUrl = new URL(musicUrl);

            } catch {

                throw new Error(
                    "Please enter a valid direct audio URL."
                );

            }


            if (!["http:", "https:"].includes(parsedUrl.protocol)) {

                throw new Error(
                    "Please enter a valid direct audio URL."
                );

            }

        }


        // CREATE GIFT OBJECT

        const giftDetails = {

            sender: senderName,

            receiver: receiverName,

            message: finalMessage,

            musicType: musicType,

            musicUrl: musicUrl

        };


        // SAVE GIFT

        submitButton.textContent =
            "Creating your surprise...";


        const giftId = await saveGift(giftDetails);


        // GENERATE LINK

        const giftLink = generateGiftLink(giftId);


        window.history.replaceState(
            {},
            "",
            giftLink
        );


        // STOP PREVIEW

        backgroundMusic.pause();


        // DISPLAY GIFT

        showGift(giftDetails);


        // RELEASE TEMPORARY PREVIEW FILE

        if (previewObjectUrl) {

            URL.revokeObjectURL(previewObjectUrl);

            previewObjectUrl = null;

        }


        // SHOW SHARE PANEL

        document.getElementById("giftLink").value =
            giftLink;


        document.getElementById("sharePanel").classList.remove(
            "hidden"
        );


        document.getElementById("createAnotherGift").classList.remove(
            "hidden"
        );


        document.getElementById("copyStatus").textContent =
            "Your personalized gift is ready!";


        formError.textContent = "";


    } catch (error) {

        formError.textContent =
            error.message || "Something went wrong.";


    } finally {

        submitButton.disabled = false;

        submitButton.innerHTML = originalButtonText;

    }

});


// ==========================================
// COPY PERSONALIZED LINK
// ==========================================

document.getElementById("copyGiftLink").addEventListener(
    "click",
    async () => {

        const link = document.getElementById("giftLink").value;

        const copyStatus = document.getElementById("copyStatus");


        try {

            await navigator.clipboard.writeText(link);

            copyStatus.textContent =
                "Link copied! Share your surprise ❤️";


        } catch (error) {

            const giftLinkInput = document.getElementById("giftLink");

            giftLinkInput.select();

            giftLinkInput.setSelectionRange(
                0,
                giftLinkInput.value.length
            );

            copyStatus.textContent =
                "Select and copy your link.";

        }

    }
);



// ==========================================
// RECEIVER MUSIC BUTTON — FIXED
// ==========================================

const playButton = document.getElementById("playMusicButton");

playButton.addEventListener("click", async () => {

    try {

        if (!backgroundMusic.src) {
            throw new Error("No music URL was loaded for this gift.");
        }

        if (backgroundMusic.paused) {

            await backgroundMusic.play();

            playButton.textContent = "♫ Music is playing — Pause";

        } else {

            backgroundMusic.pause();

            playButton.textContent = "♫ Tap to play your song";

        }

    } catch (error) {

        console.error("Veylune music playback error:", error);

        alert(
            "Music could not play.\n\n" +
            "Error: " + error.name + "\n" +
            "Details: " + error.message
        );

        playButton.textContent = "♫ Tap to play your song";

    }

});

backgroundMusic.addEventListener("ended", () => {
    playButton.textContent = "♫ Tap to play your song";
});



// ==========================================
// LOAD GIFT FROM PUBLIC LINK
// ==========================================

async function loadGiftFromLink() {

    const params = new URLSearchParams(
        window.location.search
    );

    const giftId = params.get("gift");


    if (!giftId) {

        return;

    }


    try {

        const data = await callGiftAPI({

            action: "get-gift",

            giftId: giftId

        });


        const savedGift = data.gift;


        if (!savedGift) {

            throw new Error(
                "Gift information was not found."
            );

        }


        const giftDetails = {

            sender: savedGift.sender_name,

            receiver: savedGift.receiver_name,

            message: savedGift.message,

            musicType: savedGift.music_type,

            musicUrl: savedGift.music_url

        };


        showGift(giftDetails);


        // HIDE CREATOR SHARE OPTIONS

        document.getElementById("sharePanel").classList.add(
            "hidden"
        );

        document.getElementById("createAnotherGift").classList.add(
            "hidden"
        );


    } catch (error) {

        formError.textContent = error.message;

    }

}


// ==========================================
// NEW YEAR COUNTDOWN
// ==========================================

function updateCountdown() {

    const newYear = new Date(
        "2027-01-01T00:00:00+05:30"
    );

    const now = new Date();

    const difference = newYear - now;

    const timer = document.getElementById("countdownTimer");


    if (difference <= 0) {

        timer.textContent =
            "HAPPY NEW YEAR 2027!";

        return;

    }


    const days = Math.floor(
        difference / (1000 * 60 * 60 * 24)
    );


    const hours = Math.floor(
        (difference / (1000 * 60 * 60)) % 24
    );


    const minutes = Math.floor(
        (difference / (1000 * 60)) % 60
    );


    const seconds = Math.floor(
        (difference / 1000) % 60
    );


    timer.textContent =
        `${days}D : ${hours}H : ${minutes}M : ${seconds}S`;

}


// ==========================================
// START WEBSITE
// ==========================================

updateMusicOptions();

loadGiftFromLink();

updateCountdown();

setInterval(updateCountdown, 1000);
