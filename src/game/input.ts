import { Vec2 } from "../lib/vec";

export class Input {
	private canvas: HTMLCanvasElement;

	keys: Set<string> = new Set();
	cursor: Vec2 = new Vec2();
	cursorChange: Vec2 = new Vec2();
	private previousTouch?: Touch;

	constructor(canvas: HTMLCanvasElement) {
		this.canvas = canvas;

		addEventListener("keydown", (e) => {
			if (e.repeat) {
				return;
			}
			if ((e.target as HTMLElement).nodeName == "INPUT") {
				return;
			}
			this.keys.add(e.key.toLowerCase());
		});
		addEventListener("keyup", (e) => {
			if ((e.target as HTMLElement).nodeName == "INPUT") {
				return;
			}
			this.keys.delete(e.key.toLowerCase());
		});

		this.canvas.addEventListener("pointerup", (e) => {
			if (e.pointerType !== "mouse") {
				return;
			}
			if (!document.pointerLockElement) {
				this.canvas.requestPointerLock();
			}
		});
		this.canvas.addEventListener("mousemove", (e) => {
			if (document.pointerLockElement) {
				this.cursor = new Vec2(e.pageX, e.pageY);
				this.cursorChange = new Vec2(this.cursorChange.x + e.movementX, this.cursorChange.y + e.movementY);
			}
		})
		this.canvas.addEventListener("touchmove", (e) => {
			if (document.pointerLockElement) {
				return;
			}
			this.cursor = new Vec2(e.touches[0].pageX, e.touches[0].pageY);
			if (this.previousTouch) {
				this.cursorChange = new Vec2(e.touches[0].pageX - this.previousTouch.pageX, e.touches[0].pageY - this.previousTouch.pageY);
			}
			this.previousTouch = e.touches[0];
		})
		this.canvas.addEventListener("touchend", (e) => {
			this.previousTouch = undefined;
		});
	}

	resetCursorChange() {
		this.cursorChange = new Vec2();
	}

}