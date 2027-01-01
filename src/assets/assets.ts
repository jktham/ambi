import { Bbox } from "../game/bbox";
import { parseMeshOBJ, parseMaterialMTL, parseFontFNT, parseMeshJSON, parseTextureJSON, parseTexturePNGJPG, parseShader } from "./parse";
import { generateCollider, generateBbox } from "./generate";
import { Vec2, Vec3 } from "../lib/vec";
import { DEV } from "../main";
import { Object } from "../game/object";
import { parseGltf, type GltfStruct } from "./parseGltf";
import type { PointLight } from "../render/uniforms";
import type { Camera } from "../game/camera";

/** supported shader filetypes */
const shaderTypes = ["wgsl"] as const;
type ShaderTypes = typeof shaderTypes[number];

/** path relative to public/shaders/ */
export type ShaderPath = `${string}.${ShaderTypes}`;
/** path relative to public/shaders/ */
export type VertShaderPath = `${string}.vert.${ShaderTypes}`;
/** path relative to public/shaders/ */
export type FragShaderPath = `${string}.frag.${ShaderTypes}`;


/** supported mesh filetypes */
const meshTypes = ["obj", "json"] as const;
type MeshTypes = typeof meshTypes[number];

/** label created in scene */
export type DynamicMeshLabel = `:${string}`;

/** path relative to public/meshes/ */
export type MeshPath = `${string}.${MeshTypes}`;

/** path relative to public/meshes/ or dynamic label */
export type MeshLabel = DynamicMeshLabel | MeshPath;


/** supported texture filetypes */
const textureTypes = ["png", "jpg", "json"] as const;
type TextureTypes = typeof textureTypes[number];

/** label created in scene */
export type DynamicTextureLabel = `:${string}`;

/** special labels from renderer that are intercepted before asset load */
export type BuiltinTextureLabel = `$${"shadowmap" | "framebuffer" | `portal_${number}`}`;

/** path relative to public/textures/ */
export type TexturePath = `${string}.${TextureTypes}`;

/** path relative to public/textures/ or dynamic or builtin label */
export type TextureLabel = DynamicTextureLabel | BuiltinTextureLabel | TexturePath;


/** supported material filetypes, wavefront mtl with pbr extensions */
const materialTypes = ["mtl"] as const;
type MaterialTypes = typeof materialTypes[number];

/** path relative to public/meshes/ (since they are usually exported next to the mesh) */
export type MaterialPath = `${string}.${MaterialTypes}`;


/** supported font descriptor filetypes, bmfont compatible text file */
const fontTypes = ["fnt"] as const;
type FontTypes = typeof fontTypes[number];

/** path relative to public/fonts/ */
export type FontPath = `${string}.${FontTypes}`;


/** path relative to public/gtlfs/ */
export type GltfPath = `${string}.gltf`;


export type Shader = {
	path: ShaderPath;
	/** shader code */
	code: string;
	/** shader stage */
	stage: "vert" | "frag" | "post" | "any";
};

export type Mesh = {
	path: MeshLabel;
	/** packed f32 array with length size\*stride, triangulated vertices (pos xyz, normal xyz, color rgba, texcoord uv, tangent xyz) */
	data: Float32Array;
	/** number of vertices */
	size: number;
	/** floats per vertex */
	stride: number;
};

export type Texture = {
	path: TextureLabel;
	/** packed u8 array with length width\*height\*4 */
	data: Uint8ClampedArray;
	width: number;
	height: number;
	/** true if this is an empty dummy texture for builtins */
	builtin?: boolean;
};

export type Collider = {
	path: MeshLabel;
	/** bounding box (local space) */
	bbox: Bbox;
	/** array of triangle vertices (local space) */
	triangles: [Vec3, Vec3, Vec3][];
	/** number of triangles */
	size: number;
};

/** map of mtl map label to concrete texture path */
export type Material = {
	path: MaterialPath;
	ambient: Vec3;
	diffuse: Vec3;
	specular: Vec3;
	specular_exponent: number;
	alpha: number,
	diffuse_map?: TexturePath;
	normal_map?: TexturePath;
	roughness_map?: TexturePath;
	specular_map?: TexturePath;
};

/** 
 * bmf font descriptor, used to generate text quads. image data held in separate texture atlas
 * https://www.angelcode.com/products/bmfont/doc/file_format.html
 */
export type Font = {
	path: FontPath;
	resolution: Vec2;
	line_height: number;
	base: number;
	chars: {
		id: number;
		pos: Vec2;
		size: Vec2;
		offset: Vec2;
		advance: number;
	}[],
	/** first, second, amount */
	kernings: {
		first: number,
		second: number,
		amount: number,	
	}[];
};

/** supports .gltf/.bin split files, .jpg textures */
export type Gltf = {
	path: GltfPath;
	struct: GltfStruct;
	objects: Object[];
	meshes: Mesh[];
	colliders: Collider[];
	textures: Texture[];
	lights: PointLight[];
	cameras: Camera[];
};

/** loads, processes and caches assets */
export class Assets {
	shaders: Map<ShaderPath, Shader> = new Map();
	meshes: Map<MeshLabel, Mesh> = new Map();
	textures: Map<TextureLabel, Texture> = new Map();
	colliders: Map<MeshLabel, Collider> = new Map();
	bboxes: Map<MeshLabel, Bbox> = new Map();
	materials: Map<MaterialPath, Material> = new Map();
	fonts: Map<FontPath, Font> = new Map();
	gltfs: Map<GltfPath, Gltf> = new Map();


	/** load .wgsl shader from public/shaders/ */
	async loadShader(path: ShaderPath): Promise<Shader> {
		if (this.shaders.has(path)) {
			return this.shaders.get(path)!;
		}

		const type = (path.split(".").pop() || "") as ShaderTypes;
		if (!shaderTypes.includes(type)) {
			throw new Error(`unknown shader type: ${path}`);
		}

		if (!await this.fileExists(`/shaders/${path}`)) {
			throw new Error(`shader does not exist: ${path}`);
		}
		
		let file = await this.fetchFile(`/shaders/${path}`);
		let shader = parseShader(path, file);

		shader = await this.preprocessShader(shader);
		
		this.shaders.set(path, shader);
		return shader;
	}

	/** load .obj or .json mesh from public/meshes/, or instantly return a dynamic mesh */
	async loadMesh(path: MeshLabel): Promise<Mesh> {
		if (this.meshes.has(path)) {
			return this.meshes.get(path)!;
		}

		if (path.startsWith(":")) { // dynamic meshes must be added to this.meshes before load
			throw new Error(`uninitialized dynamic mesh label: ${path}`);
		}

		const type = (path.split(".").pop() || "") as MeshTypes;
		if (!meshTypes.includes(type)) {
			throw new Error(`unknown mesh type: ${path}`);
		}

		if (!await this.fileExists(`/meshes/${path}`)) {
			throw new Error(`mesh does not exist: ${path}`);
		}

		switch (type) {
			case "obj": { // braces for block scoped variables
				let file = await this.fetchFile(`/meshes/${path}`);
				let mesh = parseMeshOBJ(path, file);
				this.meshes.set(path, mesh);
				return mesh;
			}
			case "json": {
				let file = await this.fetchFile(`/meshes/${path}`);
				let mesh = parseMeshJSON(path, file);
				this.meshes.set(path, mesh);
				return mesh;
			}
		}
	}

	/** load .png, .jpg or .json texture from public/textures/, or instantly return a builtin or dynamic texture */
	async loadTexture(path: TextureLabel): Promise<Texture> {
		if (this.textures.has(path)) {
			return this.textures.get(path)!;
		}

		if (path.startsWith(":")) { // dynamic textures must be added to this.textures before load
			throw new Error(`uninitialized dynamic texture label: ${path}`);
		}
		if (path.startsWith("$")) { // builtin dummy texture, intercepted by renderer
			return {
				path: path,
				data: new Uint8ClampedArray(),
				width: 0,
				height: 0,
				builtin: true,
			};
		}

		const type = (path.split(".").pop() || "") as TextureTypes;
		if (!textureTypes.includes(type)) {
			throw new Error(`unknown texture type: ${path}`);
		}

		if (!await this.fileExists(`/textures/${path}`)) {
			throw new Error(`texture does not exist: ${path}`);
		}
		
		switch (type) {
			case "png":
			case "jpg": {
				try {
					let file = await this.fetchFileBase64(`/textures/${path}`);
					let texture = await parseTexturePNGJPG(path, file);
					this.textures.set(path, texture);
					return texture;

				} catch (e) {
					throw new Error(`invalid texture data: ${path}`);
				}
			}
			case "json": {
				let file = await this.fetchFile(`/textures/${path}`);
				let texture = parseTextureJSON(path, file);
				this.textures.set(path, texture);
				return texture;
			}
		}
	}

	/** generate collider based on .obj or .json mesh from public/meshes/ */
	async loadCollider(path: MeshLabel): Promise<Collider> {
		if (this.colliders.has(path)) {
			return this.colliders.get(path)!;
		}

		// dynamic colliders can be generated from existing dynamic mesh
		
		let mesh = await this.loadMesh(path);
		let collider = generateCollider(path, mesh.data);

		this.colliders.set(path, collider);
		return collider;
	}

	/** returns new bbox based on .obj or .json mesh */
	async loadBbox(path: MeshLabel): Promise<Bbox> {
		if (this.bboxes.has(path)) {
			return this.bboxes.get(path)!;
		}

		let mesh = await this.loadMesh(path);
		let bbox = generateBbox(mesh.data);
		this.bboxes.set(path, bbox);
		return bbox;
	}

	/** returns map of texture labels to texture paths defined in .mtl */
	async loadMaterial(path: MaterialPath): Promise<Material> {
		if (this.materials.has(path)) {
			return this.materials.get(path)!;
		}

		const type = (path.split(".").pop() || "") as MaterialTypes;
		if (!materialTypes.includes(type)) {
			throw new Error(`unknown mtl type: ${path}`);
		}

		if (!await this.fileExists(`/meshes/${path}`)) {
			throw new Error(`mtl does not exist: ${path}`);
		}

		let file = await this.fetchFile(`/meshes/${path}`);
		let material = parseMaterialMTL(path, file);
		this.materials.set(path, material);
		return material;
	}

	/** returns font offsets */
	async loadFont(path: FontPath): Promise<Font> {
		if (this.fonts.has(path)) {
			return this.fonts.get(path)!;
		}

		const type = (path.split(".").pop() || "") as FontTypes;
		if (!fontTypes.includes(type)) {
			throw new Error(`unknown font type: ${path}`);
		}

		if (!await this.fileExists(`/fonts/${path}`)) {
			throw new Error(`font does not exist: ${path}`);
		}

		let file = await this.fetchFile(`/fonts/${path}`);
		let font = parseFontFNT(path, file);
		this.fonts.set(path, font);
		return font;
	}

	/** returns gltf struct */
	async loadGltf(path: GltfPath): Promise<Gltf> {
		if (this.gltfs.has(path)) {
			return this.gltfs.get(path)!;
		}

		const type = path.split(".").pop() || "";
		if (type != "gltf") {
			throw new Error(`unknown gltf type: ${path}`);
		}

		if (!await this.fileExists(`/gltfs/${path}`)) {
			throw new Error(`gltf does not exist: ${path}`);
		}

		let file = await this.fetchFile(`/gltfs/${path}`);
		let struct = JSON.parse(file) as GltfStruct;

		let split = path.split("/");
		split.pop();
		let dir = `gltfs/${split.join("/")}`;

		let buffers: ArrayBuffer[] = [];
		for (let b of struct.buffers) {
			let buffer = await this.fetchFileBinary(`/${dir}/${b.uri}`);
			buffers.push(buffer);
		}

		let imageData: string[] = [];
		for (let i of struct.images ?? []) {
			let file = await this.fetchFileBase64(`/${dir}/${i.uri}`);
			imageData.push(file);
		}

		let gltf = await parseGltf(path, struct, buffers, imageData);

		this.gltfs.set(path, gltf);
		return gltf;
	}

	private async fileExists(path: string): Promise<boolean> {
		try {
			const gzip = !DEV;
			let res = await fetch(path + (gzip ? ".gz" : ""), { method: "HEAD" });
			return res.ok;
		} catch (e) {
			return false;
		}
	}

	private async fetchFile(path: string): Promise<string> {
		try {
			const gzip = !DEV;
			let res = await fetch(path + (gzip ? ".gz" : "")).then(res => res.text());
			return res;
		} catch (e) {
			console.error(e);
			return "";
		}
	}

	private async fetchFileBase64(path: string): Promise<string> {
		try {
			const gzip = !DEV;
			let blob = await fetch(path + (gzip ? ".gz" : "")).then(res => res.blob());
			let b64 = await new Promise((resolve, _) => {
				const reader = new FileReader();
				reader.onloadend = () => resolve(reader.result);
				reader.readAsDataURL(blob);
			});
			return b64 as string;
		} catch (e) {
			console.error(e);
			return "";
		}
	}

	private async fetchFileBinary(path: string): Promise<ArrayBuffer> {
		try {
			const gzip = !DEV;
			let bytes = await fetch(path + (gzip ? ".gz" : "")).then(res => res.bytes());
			return bytes.buffer;
		} catch (e) {
			console.error(e);
			return new ArrayBuffer();
		}
	}

	/** resolve #import in shaders relative to its path */
	private async preprocessShader(shader: Shader): Promise<Shader> {
		let out = "";
		for (let line of shader.code.split(/\r?\n/)) {
			if (line.startsWith("#import ")) {
				let currentPath = shader.path.split("/").slice(0, -1).join("/").replace("/shaders/", "") + "/";
				let relPath = line.replace(/#import\s+/, "").replace(/"/g, "");
				let absPath = currentPath + relPath;
				line = await this.loadShader(absPath as ShaderPath).then(s => s.code);
			}
			out += line + "\n";
		}
		shader.code = out;
		return shader;
	}

	clear() {
		this.shaders.clear();
		this.meshes.clear();
		this.textures.clear();
		this.colliders.clear();
		this.bboxes.clear();
		this.materials.clear();
		this.fonts.clear();
	}

	/** returns number of assets in cache */
	size(): number {
		return this.shaders.size
			+ this.meshes.size
			+ this.textures.size
			+ this.colliders.size
			+ this.bboxes.size
			+ this.materials.size
			+ this.fonts.size;
	}
}
