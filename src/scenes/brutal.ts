import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { InstancedUniforms, PhongUniforms, PostCrtUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Assets, MeshPath } from "../assets/assets";
import type { Player } from "../game/player";

export class BrutalScene extends Scene {
	phong = new PhongUniforms();

	constructor() {
		super();

		this.name = "brutal";
		this.spawnPos = new Vec3(0, 2, 1);
		
		this.phong.light.pos = new Vec3(100, 300, 200);
		this.phong.light.diffuse = new Vec3(1.0, 0.2, 0.2);
		this.phong.light.specular = Vec3.splat(0.0);
		this.phong.material.specular = Vec3.splat(0.0);
		this.post.uniforms = new PostCrtUniforms();

		this.preload = {
			shaders: ["shaders/post/crt.frag.wgsl", "shaders/world/phong.frag.wgsl", "shaders/world/instanced.vert.wgsl"],
			textures: ["textures/materials/concrete.jpg", "textures/colors/white.png"],
			meshes: ["meshes/brutal/tiles/path_straight.obj", "meshes/brutal/tiles/path_cross.obj", "meshes/brutal/tiles/path_fork.obj", "meshes/brutal/tiles/path_end.obj", "meshes/brutal/tiles/path_turn.obj", "meshes/brutal/tiles/tower.obj", "meshes/uvsphere.obj"],
			colliders: ["meshes/brutal/tiles/path_straight.obj", "meshes/brutal/tiles/path_cross.obj", "meshes/brutal/tiles/path_fork.obj", "meshes/brutal/tiles/path_end.obj", "meshes/brutal/tiles/path_turn.obj", "meshes/brutal/tiles/tower.obj"],
		};
	}

	async constructorAsync(assets: Assets) {
		this.post.shader = await assets.loadShader("shaders/post/crt.frag.wgsl");
	}

	async init(assets: Assets) {
		const size = 21;
		const scale = 20.0;
		let tiles = getTiles();
		let cells = generateCells(size, tiles);

		let instanceModels: Map<MeshPath, Mat4[]> = new Map();
		for (let tile of tiles) {
			instanceModels.set(tile.mesh, []);
		}

		for (let i=0; i<size; i++) {
			for (let j=0; j<size; j++) {
				let tile = cells[i][j].candidates[0];
				if (!tile) continue;

				let colliderObj = new Object();
				colliderObj.name = `tile_collider_${i}_${j}`;
				colliderObj.visible = false;
				colliderObj.model = Mat4.transform(new Vec3(i - Math.floor(size/2), 0.0, j - Math.floor(size/2)).mul(scale), new Vec3(0, tile.rotation*Math.PI/2.0, 0), scale / 10.0);
				colliderObj.collider = await assets.loadCollider(tile.mesh);
				this.objects.push(colliderObj);

				instanceModels.get(tile.mesh)!.push(colliderObj.model);
			}
		}

		for (let [mesh, models] of instanceModels.entries()) {
			let u = new InstancedUniforms();
			u.models = models;
			u.normals = models.map(m => m.inverse().transpose());
			u.instanceCount = models.length;

			let tileObj = new Object();
			tileObj.name = `tiles_${mesh}`;
			tileObj.mesh = await assets.loadMesh(mesh);
			tileObj.frag.textures = [await assets.loadTexture("textures/materials/concrete.jpg")];
			tileObj.frag.shader = await assets.loadShader("shaders/world/phong.frag.wgsl");
			tileObj.frag.uniforms = this.phong;
			tileObj.vert.shader = await assets.loadShader("shaders/world/instanced.vert.wgsl");
			tileObj.vert.uniforms = u;
			this.objects.push(tileObj);
		}

		let sun = new Object();
		sun.name = "sun";
		sun.model = Mat4.transform(this.phong.light.pos, new Vec3(), 20.0);
		sun.mesh = await assets.loadMesh("meshes/uvsphere.obj");
		sun.frag.textures = [await assets.loadTexture("textures/colors/white.png")];
		sun.color = new Vec4(0.8, 0.1, 0.1, 1.0);
		sun.mask = 1;
		this.objects.push(sun);
	}

	async handleInput(keys: Set<string>, cursor: Vec2, cursorChange: Vec2, time: number, deltaTime: number, player: Player, assets: Assets) {
        player.moveWalk(keys, deltaTime, this.objects, this.gravity);
        player.rotate(cursorChange);
	}
}

const sockets = ["path", "none", "tower"] as const;
type Socket = typeof sockets[number];

type Tile = {
	mesh: MeshPath;
	rotation: number; // 0-3
	sockets: Socket[][]; // NESW
	weight: number;
}

type Cell = {
	candidates: Tile[];
}

function getTiles(): Tile[] {
	let tiles: Tile[] = [];

	for (let r of [0, 1, 2, 3]) {
		let t: Tile = {
			mesh: "meshes/brutal/tiles/path_straight.obj",
			rotation: r,
			sockets: [["path"], ["none"], ["path"], ["none"]],
			weight: 1.2
		};
		tiles.push(t);
		t = {
			mesh: "meshes/brutal/tiles/path_cross.obj",
			rotation: r,
			sockets: [["path"], ["path"], ["path"], ["path"]],
			weight: 0.5
		};
		tiles.push(t);
		t = {
			mesh: "meshes/brutal/tiles/path_fork.obj",
			rotation: r,
			sockets: [["none"], ["path"], ["path"], ["path"]],
			weight: 1
		};
		tiles.push(t);
		t = {
			mesh: "meshes/brutal/tiles/path_end.obj",
			rotation: r,
			sockets: [["none"], ["none"], ["path"], ["none"]],
			weight: 1
		};
		tiles.push(t);
		t = {
			mesh: "meshes/brutal/tiles/path_turn.obj",
			rotation: r,
			sockets: [["none"], ["path"], ["path"], ["none"]],
			weight: 2
		};
		tiles.push(t);
		// t = {
		// 	mesh: "meshes/brutal/tiles/plaza.obj",
		// 	rotation: r,
		// 	sockets: [["path", "none"], ["path", "none"], ["path", "none"], ["path", "none"]],
		// 	weight: 0.05
		// };
		// tiles.push(t);
		t = {
			mesh: "meshes/brutal/tiles/tower.obj",
			rotation: r,
			sockets: [["path", "none"], ["path", "none"], ["path", "none"], ["path", "none"]],
			weight: 0.05
		};
		tiles.push(t);
	}

	return tiles;
}

function generateCells(size: number, tiles: Tile[]): Cell[][] {
	let cells: Cell[][] = new Array(size).fill([]).map(() => new Array(size));

	for (let i=0; i<size; i++) {
		for (let j=0; j<size; j++) {
			let c: Cell = {
				candidates: tiles
			};
			cells[i][j] = c;
		}
	}

	let maxEntropy = 0;
	let iterations = 0;
	while (maxEntropy != 1 && iterations < 10000) {
		iterations++;

		maxEntropy = 1;
		let minEntropy = Infinity;
		for (let i=0; i<size; i++) {
			for (let j=0; j<size; j++) {
				let entropy = cells[i][j].candidates.length;
				maxEntropy = Math.max(maxEntropy, entropy);
				if (entropy > 1) minEntropy = Math.min(minEntropy, entropy);
			}
		}

		let minCoords: [number, number][] = [];
		for (let i=0; i<size; i++) {
			for (let j=0; j<size; j++) {
				let entropy = cells[i][j].candidates.length;
				if (entropy == minEntropy) {
					minCoords.push([i, j]);
				}
			}
		}

		if (minCoords.length > 0) {
			let collapseCoords = minCoords[Math.floor(Math.random() * minCoords.length)];
			let collapseCell = cells[collapseCoords[0]][collapseCoords[1]];

			let weightSum = collapseCell.candidates.map((t) => t.weight).reduce((weight, sum) => weight + sum);
			let weightPrefix = collapseCell.candidates.map((t) => t.weight / weightSum);
			for (let i=1; i<weightPrefix.length; i++) {
				weightPrefix[i] += weightPrefix[i-1];
			}
			let r = Math.random();
			for (let i=0; i<weightPrefix.length; i++) {
				if (r <= weightPrefix[i] || i == weightPrefix.length-1) {
					collapseCell.candidates = [collapseCell.candidates[i]];
					break;
				}
			}

			let neighbors: (Cell|undefined)[] = [
				collapseCoords[1]-1 >= 0 ? cells[collapseCoords[0]][collapseCoords[1]-1] : undefined, // N
				collapseCoords[0]+1 < size ? cells[collapseCoords[0]+1][collapseCoords[1]] : undefined, // E
				collapseCoords[1]+1 < size ? cells[collapseCoords[0]][collapseCoords[1]+1] : undefined, // S
				collapseCoords[0]-1 >= 0 ? cells[collapseCoords[0]-1][collapseCoords[1]] : undefined, // W
			];
			for (let i=0; i<4; i++) {
				let n = neighbors[i];
				let c = collapseCell.candidates[0];
				if (!n) continue;

				n.candidates = n.candidates.filter((t) => {
					for (let s of t.sockets[(i + t.rotation + 2) % 4]) {
						if (c.sockets[(i + c.rotation) % 4].includes(s)) return true;
					}
				});
			}
		}
	}

	return cells;
}
