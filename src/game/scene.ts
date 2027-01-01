import type { Player } from "./player";
import type { Object } from "./object";
import type { Trigger } from "./trigger";
import { Vec2, Vec3 } from "../lib/vec";
import type { Camera } from "./camera";
import type { Assets, FontPath, GltfPath, MaterialPath, MeshPath, ShaderPath, TexturePath } from "../assets/assets";
import { PostShaderStage } from "../render/shader_stage";
import type { Params } from "../gui/params";

export class Scene {
	name: string = "none";
	resolution: Vec2 = new Vec2(960, 540);
	gravity: number = 9.81;
	spawnPos: Vec3 = new Vec3();
	/** pitch, yaw, roll */
	spawnRot: Vec3 = new Vec3();

	/** post fragment shader */
	post: PostShaderStage = new PostShaderStage();

	/** user editable params */
	params: Params = new Map([
		["gravity", ["number", "none"]],
		["spawnPos", ["vec3", "reload"]],
		["spawnRot", ["vec3", "reload"]],
	]);

	/** renders depth to $shadowmap builtin texture */
	shadowCamera?: Camera;
	/** renders color to $portal_i builtin texture */
	portalCameras: Camera[] = [];

	objects: Object[] = [];
	triggers: Trigger[] = [];

	/** list of assets to preload before scene init */
	preload: {
		shaders?: ShaderPath[],
		textures?: TexturePath[],
		meshes?: MeshPath[],
		colliders?: MeshPath[],
		bboxes?: MeshPath[],
		materials?: MaterialPath[],
		fonts?: FontPath[],
		gltfs?: GltfPath[],
	} = {
		shaders: [],
		textures: [],
		meshes: [],
		colliders: [],
		bboxes: [],
		materials: [],
		fonts: [],
		gltfs: [],
	}

	/** called after constructor, doesnt rerun on scene reload */
	async constructorAsync(assets: Assets) {
		
	}

	/** undoes previous init */
	reset() {
		this.objects = [];
		this.triggers = [];
	}

	/** called before first update, use to spawn objects and such */
	async init(assets: Assets) {

	}

	/** called every frame after scene is loaded */
	async update(time: number, deltaTime: number, player: Player, assets: Assets) {
		
	}

	/** called before update each frame, defaults to flying camera */
	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveFly(keys, deltaTime);
        player.rotate(cursorChange);
	}

	/** get first object with name */
	getObject(name: string): Object | undefined {
		let found = this.objects.find((obj) => obj.name == name);
		return found;
	}

	/** get all objects with tag */
	getObjects(tag: string): Object[] {
		let found = this.objects.filter((obj) => obj.tags.includes(tag));
		return found;
	}
}
