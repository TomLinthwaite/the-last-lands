// The music on the front page, both versions of it at once as the game plays them, and a film that keeps still for whoever's asked for that.
"use strict";

const LEAD = 0.25; // how much of the end comes before the beginning in each file, and of the beginning after the end
const CROSSES = { fight: 0.6, calm: 2.5 }; // how many seconds it takes to turn into the other
const box = document.querySelector(".music");
const film = document.querySelector(".film");

if (film && matchMedia("(prefers-reduced-motion: reduce)").matches) {
	film.autoplay = false;
	film.pause();
}

if (box && (window.AudioContext || window.webkitAudioContext)) {
	const places = [...box.querySelectorAll("[data-music]")];
	const fight = box.querySelector(".fight");
	const says = box.querySelector(".says");
	const fetched = {};
	let sound = null;
	let playing = null;
	let fighting = false;
	box.hidden = false;

	const show = (text) => {
		for (const each of places) each.setAttribute("aria-pressed", String(playing !== null && playing.name === each.dataset.music));
		fight.disabled = playing === null;
		fight.textContent = fighting ? "End the fight" : "Start a fight";
		box.classList.toggle("fighting", fighting);
		says.textContent = text;
	};

	const bring = (name) => {
		fetched[name] ??= fetch(name + ".m4a").then((it) => {
			if (!it.ok) throw new Error(name);
			return it.arrayBuffer();
		}).then((it) => sound.decodeAudioData(it));
		fetched[name].catch(() => delete fetched[name]);
		return fetched[name];
	};

	const turn = (to, over) => {
		const now = sound.currentTime;
		for (const [version, loud] of Object.entries(to)) {
			const gain = playing[version].gain.gain;
			gain.cancelScheduledValues(now);
			gain.setValueAtTime(gain.value, now);
			gain.linearRampToValueAtTime(loud, now + over);
		}
	};

	const stop = () => {
		const old = playing;
		if (old === null) return;
		turn({ calm: 0, fight: 0 }, 0.4);
		playing = null;
		fighting = false;
		setTimeout(() => { old.calm.from.stop(); old.fight.from.stop(); }, 500);
	};

	const play = async (button) => {
		const name = button.dataset.music;
		const was = playing;
		stop();
		if (was !== null && was.name === name) return show("");
		sound ??= new (window.AudioContext || window.webkitAudioContext)();
		if (navigator.audioSession) navigator.audioSession.type = "playback"; // or a phone on silent plays nothing
		sound.resume();
		const mine = playing = { name, calm: null, fight: null };
		show("Loading...");
		fight.disabled = true;
		let both;
		try {
			both = await Promise.all([bring(name), bring(name + "-fight")]);
		} catch {
			if (playing === mine) { playing = null; show("That didn't load. Try it again."); }
			return;
		}
		if (playing !== mine) return;
		const begins = sound.currentTime + 0.05;
		for (const [each, version] of ["calm", "fight"].entries()) {
			const from = sound.createBufferSource();
			const gain = sound.createGain();
			from.buffer = both[each];
			from.loop = true;
			from.loopStart = LEAD;
			from.loopEnd = LEAD + Number(button.dataset.lasts);
			gain.gain.value = version === "calm" ? 1 : 0;
			from.connect(gain).connect(sound.destination);
			from.start(begins, LEAD);
			mine[version] = { from, gain };
		}
		show("Exploring");
	};

	for (const each of places) each.addEventListener("click", () => play(each));
	fight.addEventListener("click", () => {
		fighting = !fighting;
		turn(fighting ? { calm: 0, fight: 1 } : { calm: 1, fight: 0 }, fighting ? CROSSES.fight : CROSSES.calm);
		show(fighting ? "Something's seen you!" : "Exploring");
	});
	show("");
}
