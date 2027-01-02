import { Renderer } from "../render/renderer";
import { Input } from "./input";
import { Scene } from "./scene";
import { Gui } from "../gui/gui";
import { Assets, type GltfPath, type MaterialPath, type MeshPath, type ShaderPath, type TexturePath } from "../assets/assets";
import { Vec3, type Vec2 } from "../lib/vec";
import { Profiler } from "../lib/profiler";
import { Player } from "./player";
import { resetIdCounter, type Object } from "./object";
import type { PostShaderStage } from "../render/shader_stage";

/** main engine class, holds subcomponents and handles update and draw loop */
export class Engine {
	assets: Assets;
	renderer: Renderer;

	input: Input;
	player: Player;
	scene: Scene;

	gui: Gui;
	profiler: Profiler;

	/** framerate limit, 0 to disable */
	framerate = 60;

	private timeOffset: number = 0;
	private deltaHist: number[] = [];
	private deltaAvg: number = 0;
	private mbMem: number = 0;
	private scheduledFrameHandle: number = 0;

	constructor(canvas: HTMLCanvasElement) {
		this.assets = new Assets();
		this.profiler = new Profiler();
		this.input = new Input(canvas);
		this.player = new Player();
		this.scene = new Scene();
		this.renderer = new Renderer(canvas, this.profiler);

		this.gui = new Gui(this); // needs some things to be constructed already
	}

	async run(scene: Scene) {
		await this.renderer.init();
		await this.setScene(scene);
	}

	async setScene(scene: Scene) {
		cancelAnimationFrame(this.scheduledFrameHandle);
		this.deltaHist = [];
        console.log(`setting scene: ${scene.name}`);
		this.gui.updateInfoText(`loading scene: ${scene.name}`);

		this.scene = scene;

		this.renderer.setResolution(this.scene.resolution, this.scene.portalCameras.length); // just for black screen during load

		resetIdCounter();

        console.log(`preloading assets`);
		await this.preloadAssets(this.scene);

        console.log(`initializing scene`);
		this.scene.reset();
		await this.scene.init(this.assets);

		this.player.position = this.scene.spawnPos.copy();
		this.player.rotation = this.scene.spawnRot.copy();
		this.player.noclip = false;
		this.player.velocity = new Vec3();

		this.gui.updateSceneSelect(this.scene.name);
		this.gui.updateNoclipSelect(this.player.noclip);
		this.gui.updateResolutionInput(this.scene.resolution);
		this.gui.updateParamsTargetSelect(this.scene);

        console.log(`loading scene`);
		await this.renderer.loadScene(this.scene);

		this.timeOffset = performance.now() / 1000; // start time at 0 after done loading scene

        console.log(`done`);
		this.loop();
	}

	async setPost(post: PostShaderStage) {
		cancelAnimationFrame(this.scheduledFrameHandle);
		this.deltaHist = [];
		console.log(`loading post: ${post.shader.path}`);
		this.gui.updateInfoText(`loading post: ${post.shader.path}`);

		await this.renderer.loadPost(post);

        console.log(`done`);
		this.loop();
	}

	async setResolution(resolution: Vec2) {
		this.renderer.setResolution(resolution, this.scene.portalCameras.length);
		await this.renderer.loadPost(this.scene.post);
		this.gui.updateResolutionInput(resolution);
	}

	private async update(time: number, frame: number, deltaTime: number) {
		this.profiler.start("  update");

		// ---- player ----
		this.profiler.start("    updatePlayer");
		await this.scene.handleInput(this.input.keys, this.input.cursor, this.input.cursorChange, time, deltaTime, this.player, this.assets);
        this.input.resetCursorChange();
		this.player.updateCamera();
		this.profiler.stop("    updatePlayer");

		// ---- scene ----
		this.profiler.start("    updateScene");

		for (let trigger of this.scene.triggers) {
			if (trigger.enabled) await trigger.test(this.player.position);
		}

		await this.scene.update(time, deltaTime, this.player, this.assets);
		
		this.player.updateCamera(); // in case position changed by update

		for (let obj of this.scene.objects.filter(obj => obj.lifetime !== undefined)) {
			obj.lifetime! -= deltaTime;
		}
		this.scene.objects.splice(0, this.scene.objects.length,...this.scene.objects.filter(obj => obj.lifetime === undefined || obj.lifetime > 0.0))

        // z-sort objects
		let dist = (obj: Object) => obj.computeWorldModel().translation().dist(this.player.camera.model.translation())
        this.scene.objects.filter(obj => obj.z_sort).sort((a, b) => dist(a) - dist(b)).map((obj, i, arr) => {
            let z_frac = (i+1) / (arr.length+1); // (0, 1)
            obj.z = Math.floor(obj.z) + z_frac;
		})
        this.scene.objects.sort((a, b) => b.z - a.z);

		this.profiler.stop("    updateScene");


		// ---- gui ----
		if (frame % 60 == 0) this.mbMem = this.renderer.resources.computeMemoryUsage();
		this.gui.updateInfoText(`\
			${(1/this.deltaAvg).toFixed(2)} fps, ${(this.deltaAvg * 1000.0).toFixed(2)} ms, ${this.mbMem.toFixed(2)} mb,\n\
			${this.scene.objects.length}t/${this.scene.objects.filter(o => o.visible).length}v/${this.scene.objects.filter(o => o.collider && o.collidable).length}c obj, \
			${this.scene.triggers.length}t/${this.scene.triggers.filter(t => t.enabled).length}e trg,\
			${this.assets.size()} ast,\
			${this.scene.objects.map(o => o.visible ? o.mesh.size : 0).reduce((p, c) => p+c, 0)} vrt,\
			${this.scene.objects.map(o => o.collidable ? o.collider?.triangles.length ?? 0 : 0).reduce((p, c) => p+c, 0)} ctri
		`);
		
		this.profiler.stop("  update");
		if (frame % 120 == 0) this.profiler.print();
	}

	private async draw(time: number, frame: number) {
		this.profiler.start("  draw");
		await this.renderer.drawScene(this.scene, this.player.camera, time, frame);
		this.profiler.stop("  draw");
	}

	private loop() {
        let t0 = 0;
		let f = 0;
        const newFrame = async (t: number) => {
			this.scheduledFrameHandle = requestAnimationFrame(newFrame);
            if (t0 == 0) {
                t0 = t;
            }
            const dt = Math.min((t - t0) / 1000, 0.1);
            if (this.framerate == 0 || dt >= 1 / this.framerate - 0.001) {
            	t0 = t;
				f++;
				this.deltaHist.push(dt);
				if (this.deltaHist.length > 60) {
					this.deltaHist.shift();
				}
				this.deltaAvg = this.deltaHist.reduce((acc, v) => acc + v, 0) / this.deltaHist.length;
				
				this.profiler.start("frame");
                await this.update(t / 1000 - this.timeOffset, f, dt);
                await this.draw(t / 1000 - this.timeOffset, f);
				this.profiler.stop("frame");
            }
        }

        this.scheduledFrameHandle = requestAnimationFrame(newFrame);
    }

	/** request and cache all needed assets in parallel, updates gui with progress */
	private async preloadAssets(scene: Scene) {
		let shaders = new Set<ShaderPath>();
		let meshes = new Set<MeshPath>();
		let textures = new Set<TexturePath>();
		let colliders = new Set<MeshPath>();
		let bboxes = new Set<MeshPath>();
		let materials = new Set<MaterialPath>();
		let gltfs = new Set<GltfPath>();

		scene.preload.shaders?.filter(p => !p.startsWith(":")).map(p => shaders.add(p));
		scene.preload.meshes?.filter(p => !p.startsWith(":")).map(p => meshes.add(p));
		scene.preload.textures?.filter(p => !p.startsWith(":")).map(p => textures.add(p));
		scene.preload.colliders?.filter(p => !p.startsWith(":")).map(p => colliders.add(p));
		scene.preload.bboxes?.filter(p => !p.startsWith(":")).map(p => bboxes.add(p));
		scene.preload.materials?.filter(p => !p.startsWith(":")).map(p => materials.add(p));
		scene.preload.gltfs?.filter(p => !p.startsWith(":")).map(p => gltfs.add(p));

		shaders.add("shaders/post/quad.vert.wgsl");
		shaders.add(scene.post.shader.path);

		let assets = [...shaders, ...meshes, ...textures, ...colliders, ...bboxes, ...materials, ...gltfs];

		let loaded: string[] = [];
		let errors: string[] = [];
		const wrapInfo = async (loader: (path: any) => Promise<any>, path: string) => {
			try {
				await loader.call(this.assets, path); // bind assets as this
				loaded.push(path);
				let remaining = assets.filter(p => !loaded.includes(p));
				this.gui.updateInfoText(`${loaded.length}/${assets.length} loading: ${remaining.length > 0 ? remaining.join(", ") : "done"}`);
			} catch (e) {
				console.error(e);
				errors.push((e as Error).message);
			}
		}

		let promises: Promise<any>[] = [];
		promises.push(...[...shaders].map((p) => wrapInfo(this.assets.loadShader, p)));
		promises.push(...[...meshes].map((p) => wrapInfo(this.assets.loadMesh, p)));
		promises.push(...[...textures].map((p) => wrapInfo(this.assets.loadTexture, p)));
		promises.push(...[...colliders].map((p) => wrapInfo(this.assets.loadCollider, p)));
		promises.push(...[...bboxes].map((p) => wrapInfo(this.assets.loadBbox, p)));
		promises.push(...[...materials].map((p) => wrapInfo(this.assets.loadMaterial, p)));
		promises.push(...[...gltfs].map((p) => wrapInfo(this.assets.loadGltfAssets, p)));
		await Promise.allSettled(promises);

		if (errors.length > 0) this.gui.updateInfoText(`${errors.length} error${errors.length > 1 ? "s" : ""}: ${errors.join(", ")}`);
	}
}