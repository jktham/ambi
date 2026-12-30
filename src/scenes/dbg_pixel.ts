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
			shaders: ["world/px_frame.frag.wgsl"],
			meshes: ["quad.obj"],
		};
	}
	
	async init(assets: Assets) {
		let obj = new Object();
		obj.model = Mat4.transform(new Vec3(0, 0, -1), new Vec3(Math.PI/2.0, 0, 0), 2);
		obj.mesh = await assets.loadMesh("quad.obj");
		obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
		obj.frag.shader = await assets.loadShader("world/px_frame.frag.wgsl");
		this.objects.push(obj);
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        // static
	}
}
