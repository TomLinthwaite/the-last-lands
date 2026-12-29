// The film on the front page keeps still for whoever's asked for that.
"use strict";

const film = document.querySelector(".film");

if (film && matchMedia("(prefers-reduced-motion: reduce)").matches) {
	film.autoplay = false;
	film.pause();
}
