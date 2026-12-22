const file = document.getElementById("file");
const audio = document.getElementById("audio");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const glow = document.querySelector(".glow");
const filename = document.getElementById("filename");
const main = document.querySelector("main");


let currentUrl;
let brightness = 0.25;
let audioCtx;
let analyzer;
let data;

file.onchange = () => {
    if (!file.files.length) return;

    if (currentUrl) {
        URL.revokeObjectURL(currentUrl);
    }

    const song = file.files[0];
    const dotIndex = song.name.lastIndexOf(".");

    currentUrl = URL.createObjectURL(song);

    audio.src = currentUrl;
    filename.textContent = dotIndex > 0
        ? song.name.slice(0, dotIndex)
        : song.name;
}

audio.onplay = () => {
    if (!audioCtx) {
        audioCtx = new AudioContext();

        const source = audioCtx.createMediaElementSource(audio);

        analyzer = audioCtx.createAnalyser();

        source.connect(analyzer);
        analyzer.connect(audioCtx.destination);

        analyzer.fftSize = 256;
        analyzer.smoothingTimeConstant = 0.85;

        data = new Uint8Array(analyzer.frequencyBinCount);
    }

    audioCtx.resume();
}

function resizeCanvas() {
    const dpr = window.devicePixelRatio || 1;

    canvas.width = canvas.clientWidth * dpr;
    canvas.height = canvas.clientHeight * dpr;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();

function updateGlow() {
    let bass = 0;
    if (data) {
        for (let i = 0; i < 4; i++) {
            bass += data[i];
        }

        bass /= 4 * 255;
    }

    const target = 0.2 + bass * 0.3;

    brightness += (target - brightness) * 0.08;

    glow.style.opacity = brightness;

    return bass;
}

function draw() {
    requestAnimationFrame(draw);

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    if (analyzer) {
        if (!audio.paused) {
            analyzer.getByteFrequencyData(data);
        } else {
            for (let i = 0; i < data.length; i++) {
                data[i] *= 0.9;
            }
        }
    }

    const bass = updateGlow();

    const centerX = width / 2;
    const centerY = height / 2;

    const size = Math.min(width, height);
    const radius = size * 0.25 + bass * size * 0.012;

    const bars = 160;

    ctx.lineCap = "round";
    ctx.lineWidth = Math.max(1.5, size * 0.005);

    for (let i = 0; i < bars; i++) {
        const angle = (i / bars) * Math.PI * 2 - Math.PI / 2;

        const index = i < bars / 2 ? i : bars - i;

        const value = data 
            ? data[index] / 255
            : 0;

        const length = 3 + value * size * 0.17;

        const x1 = centerX + Math.cos(angle) * radius;
        const y1 = centerY + Math.sin(angle) * radius;

        const x2 = centerX + Math.cos(angle) * (radius + length);
        const y2 = centerY + Math.sin(angle) * (radius + length);

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        
        ctx.strokeStyle = `rgba(255, 220, 185, ${0.45 + value * 0.55})`;

        ctx.stroke();
    }
}

draw();


document.addEventListener("keydown", (event) => {
    if (event.repeat) return;

    if (event.key.toLowerCase() === "f") {
        if (document.fullscreenElement) {
            document.exitFullscreen();
        } else {
            main.requestFullscreen();
        }
    }
});

document.addEventListener("fullscreenchange", resizeCanvas);