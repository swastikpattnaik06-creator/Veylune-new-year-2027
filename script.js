
// ==========================================
// VEYLUNE — PERSONALIZED DIGITAL GIFTS 2027
// ==========================================

// SELECT ELEMENTS

const giftForm = document.getElementById("giftForm");

const senderInput = document.getElementById("senderName");
const receiverInput = document.getElementById("receiverName");

const messageOptions = document.querySelectorAll(
    'input[name="messageType"]'
);

const customMessageBox = document.getElementById("customMessageBox");
const customMessageInput = document.getElementById("customMessage");

const musicToggle = document.getElementById("musicToggle");
const backgroundMusic = document.getElementById("backgroundMusic");

const formError = document.getElementById("formError");

const giftScreen = document.getElementById("surpriseScreen");


// ==========================================
// MESSAGE SELECTION
// ==========================================

messageOptions.forEach(option => {

    option.addEventListener("change", () => {

        const selectedMessage = document.querySelector(
            'input[name="messageType"]:checked'
        ).value;

        if (selectedMessage === "custom") {

            customMessageBox.classList.remove("hidden");
            customMessageInput.required = true;

        } else {

            customMessageBox.classList.add("hidden");
            customMessageInput.required = false;

        }

    });

});


// ==========================================
// MUSIC PREVIEW
// ==========================================

musicToggle.addEventListener("change", async () => {

    if (musicToggle.checked) {

        try {

            await backgroundMusic.play();

            formError.textContent = "";

        } catch (error) {

            musicToggle.checked = false;

            formError.textContent =
                "Please add your music file inside assets/music.mp3.";

        }

    } else {

        backgroundMusic.pause();
        backgroundMusic.currentTime = 0;

    }

});


// ==========================================
// GENERATE PERSONALIZED LINK
// ==========================================

function generateGiftLink(gift) {

    const url = new URL(window.location.href);

    url.search = "";

    url.searchParams.set("from", gift.sender);
    url.searchParams.set("to", gift.receiver);
    url.searchParams.set("message", gift.message);
    url.searchParams.set("music", gift.musicEnabled ? "1" : "0");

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

    if (gift.musicEnabled) {

        playButton.classList.remove("hidden");

    } else {

        playButton.classList.add("hidden");

    }

    window.scrollTo(0, 0);

}


// ==========================================
// CREATE GIFT
// ==========================================

giftForm.addEventListener("submit", (event) => {

    event.preventDefault();

    formError.textContent = "";

    const senderName = senderInput.value.trim();

    const receiverName = receiverInput.value.trim();

    const selectedMessage = document.querySelector(
        'input[name="messageType"]:checked'
    ).value;


    // VALIDATE NAMES

    if (!senderName || !receiverName) {

        formError.textContent = "Please enter both names.";

        return;

    }


    // GET MESSAGE

    let finalMessage;

    if (selectedMessage === "custom") {

        finalMessage = customMessageInput.value.trim();

        if (!finalMessage) {

            formError.textContent =
                "Please write your personal message.";

            return;

        }

    } else {

        finalMessage =
            "May this new year bring you endless happiness, " +
            "beautiful memories and countless reasons to smile. " +
            "May every new beginning bring something wonderful into your life.";

    }


    // STORE GIFT DETAILS

    const giftDetails = {

        sender: senderName,

        receiver: receiverName,

        message: finalMessage,

        musicEnabled: musicToggle.checked

    };


    // GENERATE LINK

    const giftLink = generateGiftLink(giftDetails);

    window.history.replaceState({}, "", giftLink);


    // SHOW GIFT

    showGift(giftDetails);


    // SHOW SHARE LINK

    document.getElementById("giftLink").value = giftLink;

    document.getElementById("sharePanel").classList.remove("hidden");

    document.getElementById("createAnotherGift").classList.remove("hidden");


    // STOP PREVIEW MUSIC

    backgroundMusic.pause();

});


// ==========================================
// COPY PERSONALIZED LINK
// ==========================================

document.getElementById("copyGiftLink").addEventListener(
    "click",
    async () => {

        const link = document.getElementById("giftLink").value;

        try {

            await navigator.clipboard.writeText(link);

            document.getElementById("copyStatus").textContent =
                "Link copied! Share your surprise ❤️";

        } catch (error) {

            document.getElementById("giftLink").select();

            document.getElementById("copyStatus").textContent =
                "Select and copy your link.";

        }

    }
);


// ==========================================
// RECEIVER MUSIC BUTTON
// ==========================================

document.getElementById("playMusicButton").addEventListener(
    "click",
    async () => {

        try {

            await backgroundMusic.play();

            document.getElementById("playMusicButton").textContent =
                "♫ Music is playing";

        } catch (error) {

            alert("Please check your music file.");

        }

    }
);


// ==========================================
// LOAD GIFT FROM SHARED LINK
// ==========================================

function loadGiftFromLink() {

    const params = new URLSearchParams(window.location.search);

    const sender = params.get("from");

    const receiver = params.get("to");

    const message = params.get("message");


    if (!sender || !receiver || !message) {

        return;

    }


    const giftDetails = {

        sender: sender,

        receiver: receiver,

        message: message,

        musicEnabled: params.get("music") === "1"

    };


    // DISPLAY RECEIVER'S GIFT

    showGift(giftDetails);


    // HIDE CREATOR'S SHARE PANEL

    document.getElementById("sharePanel").classList.add("hidden");

    document.getElementById("createAnotherGift").classList.add("hidden");

}


// ==========================================
// NEW YEAR COUNTDOWN
// ==========================================

function updateCountdown() {

    const newYear = new Date("2027-01-01T00:00:00+05:30");

    const now = new Date();

    const difference = newYear - now;

    const timer = document.getElementById("countdownTimer");


    if (difference <= 0) {

        timer.textContent = "HAPPY NEW YEAR 2027!";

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


// START WEBSITE

loadGiftFromLink();

updateCountdown();

setInterval(updateCountdown, 1000);
