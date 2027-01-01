import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Assets } from "../assets/assets";
import type { Player } from "../game/player";

export class DebugPixelScene extends Scene {
	constructor() {
		super();

		this.name = "dbg_pixel";
		this.resolution = new Vec2(96, 54);

		this.preload = {
			shaders: ["shaders/world/px_frame.frag.wgsl"],
			meshes: ["meshes/quad.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.name = "quad";
		obj.model = Mat4.transform(new Vec3(0, 0, -1), new Vec3(Math.PI/2.0, 0, 0), 2);
		obj.mesh = await assets.loadMesh("meshes/quad.obj");
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("shaders/world/px_frame.frag.wgsl");
		this.objects.push(obj);
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        let obj = this.objects[0];
		if (keys.has("a")) {
			obj.frag.config.x -= 1;
		}
		if (keys.has("d")) {
			obj.frag.config.x += 1;
		}
		if (keys.has("w")) {
			obj.frag.config.y -= 1;
		}
		if (keys.has("s")) {
			obj.frag.config.y += 1;
		}
		obj.update = true;
	}
}
