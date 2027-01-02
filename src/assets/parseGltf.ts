import { Mat4, Quat, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Collider, GltfScene, GltfAssets, GltfPath, Mesh, Texture, Assets, Material } from "./assets";
import { MESH_STRIDE } from "./constants";
import { generateCollider } from "./generate";
import { Vertex, computeTangent, parseTexturePNGJPG } from "./parse";
import { Object } from "../game/object";
import type { PointLight } from "../render/uniforms";
import { Camera } from "../game/camera";
import { clamp } from "../lib/math";

export type ElementType = "SCALAR" | "VEC2" | "VEC3" | "VEC4" | "MAT2" | "MAT3" | "MAT4";
export type ComponentType = 5120 | 5121 | 5122 | 5123 | 5125 | 5126;

export const ComponentBytes: Map<ComponentType, number> = new Map([
	[5120, 1],
	[5121, 1],
	[5122, 2],
	[5123, 2],
	[5125, 4],
	[5126, 4],
]);

/** .gltf json structure */
export type GltfStruct = {
	accessors: {
		bufferView: number;
		componentType: ComponentType;
		count: number;
		type: ElementType;
	}[];
	asset: {
		generator: string;
		version: string;
	};
	bufferViews: {
		buffer: number;
		byteLength: number;
		byteOffset: number;
		target: number;
	}[];
	buffers: {
		byteLength: number;
		uri: string;
	}[];
    cameras?: {
        name: string;
        perspective?: {
            aspectRatio?: number;
            yfov?: number;
            zfar?: number;
            znear?: number;
        };
        type: string;
    }[];
    extensions?: {
	    KHR_lights_punctual?: {
			lights?: {
                color?: [number, number, number];
                intensity?: number;
                type: string;
                name: string;
            }[];
		};
	};
	images?: {
		mimeType: string;
		name: string;
		uri: string;
	}[];
	materials: {
		doubleSided: boolean;
		name: string;
		pbrMetallicRoughness?: {
			baseColorFactor?: [number, number, number, number];
			baseColorTexture?: {
				index: number;
			};
            metallicRoughnessTexture?: {
                index: number;
            };
			metallicFactor?: number;
			roughnessFactor?: number;
		};
        extensions?: {
            KHR_materials_specular?: {
			    specularColorFactor?: [number, number, number];
                specularTexture?: {
                    index: number;
                };
            };
        };
        normalTexture?: {
            index: number;
        };
	}[];
	meshes: {
		name: string;
		primitives: {
			attributes: {
				NORMAL: number;
				POSITION: number;
				TANGENT?: number;
				TEXCOORD_0: number;
				COLOR_0?: number;
				JOINTS_0?: number;
				WEIGHTS_0?: number;
			};
			indices: number;
			material: number;
		}[];
	}[];
	nodes: {
		mesh?: number;
		name: string;
		children?: number[];
		translation?: [number, number, number];
		rotation?: [number, number, number, number]; // Quat
		scale?: [number, number, number];
		camera?: number;
		extensions?: {
            KHR_lights_punctual?: {
                light?: number;
            };
        };
	}[];
	samplers: {
		magFilter: number;
		minFilter: number;
	}[];
	scene: number;
	scenes: {
		name: string;
		nodes: number[];
	}[];
	textures: {
		sampler: number;
		source: number;
	}[];
};

function sliceBuffer(struct: GltfStruct, buffers: ArrayBuffer[], viewIndex: number): ArrayBuffer {
    const bufferView = struct.bufferViews[viewIndex];
    const buffer = buffers[bufferView.buffer];
    const data = buffer.slice(bufferView.byteOffset, bufferView.byteOffset + bufferView.byteLength);
    return data;
}

type TypedArray =
  | Int8Array
  | Uint8Array
  | Int16Array
  | Uint16Array
  | Uint32Array
  | Float32Array

function castBuffer(buffer: ArrayBuffer, componentType: ComponentType): TypedArray {
    switch (componentType) {
        case 5120: {
            return new Int8Array(buffer);
        }
        case 5121: {
            return new Uint8Array(buffer);
        }
        case 5122: {
            return new Int16Array(buffer);
        }
        case 5123: {
            return new Uint16Array(buffer);
        }
        case 5125: {
            return new Uint32Array(buffer);
        }
        case 5126: {
            return new Float32Array(buffer);
        }
    }
}

type ElementList = (number | Vec2 | Vec3 | Vec4)[];

function unpackElements(buffer: TypedArray, elementType: ElementType): ElementList {
    switch (elementType) {
        case "SCALAR": {
            const stride = 1;
            let typed = [];
            for (let i=0; i<buffer.length; i+=stride) {
                typed.push(buffer[i]);
            }
            return typed;
        }
        case "VEC2": {
            const stride = 2;
            if (buffer.length % stride != 0) {
                throw new Error(`bad buffer size for type ${elementType}: ${buffer.length}`);
            }
            let typed = [];
            for (let i=0; i<buffer.length; i+=stride) {
                typed.push(new Vec2(...buffer.slice(i, i+stride)));
            }
            return typed;
        }
        case "VEC3": {
            const stride = 3;
            if (buffer.length % stride != 0) {
                throw new Error(`bad buffer size for type ${elementType}: ${buffer.length}`);
            }
            let typed = [];
            for (let i=0; i<buffer.length; i+=stride) {
                typed.push(new Vec3(...buffer.slice(i, i+stride)));
            }
            return typed;
        }
        case "VEC4": {
            const stride = 4;
            if (buffer.length % stride != 0) {
                throw new Error(`bad buffer size for type ${elementType}: ${buffer.length}`);
            }
            let typed = [];
            for (let i=0; i<buffer.length; i+=stride) {
                typed.push(new Vec4(...buffer.slice(i, i+stride)));
            }
            return typed;
        }
        default: {
            throw new Error(`unknown accessor type ${elementType}`);
        }
    }
}

function getElementList(struct: GltfStruct, buffers: ArrayBuffer[], accessorIndex: number): ElementList {
    const accessor = struct.accessors[accessorIndex];
    const slice = sliceBuffer(struct, buffers, accessor.bufferView);
    const casted = castBuffer(slice, accessor.componentType);
    const elements = unpackElements(casted, accessor.type);
    return elements;
}

function buildVertexBuffer(indices: number[], pos: Vec3[], uv: Vec2[], normal: Vec3[], color: (Vec3 | Vec4)[] | undefined, tangent: Vec4[] | undefined): Float32Array {
    if (pos.length != uv.length || 
        pos.length != normal.length || 
        color != undefined && pos.length != color.length || 
        tangent != undefined && pos.length != tangent.length
    ) {
        throw new Error(`mismatched data arrays: ${pos.length}, ${uv.length}, ${normal.length}, ${color?.length}, ${tangent?.length}`);
    }

    let verts: Vertex[] = [];
    for (let i=0; i<pos.length; i++) {
        let vertex = new Vertex();
        vertex.pos = pos[i];
        vertex.uv = new Vec2(uv[i].x, 1 - uv[i].y);
        vertex.normal = normal[i];
        if (color != undefined) {
            let col = color[i];
            if (col.data.find(v => v > 1)) { // uint color
                col = col.div(255);
            }
            vertex.color = new Vec4(...[...col.data, 1.0]) // alpha 1 if vec3
        }
        if (tangent != undefined) {
            vertex.tangent = new Vec3(...tangent[i].data.slice(0, 3));
            if (tangent[i].w < 0) { // w indicates handedness
                tangent[i].z *= -1;
            }
        }

        verts.push(vertex);
    }

    let data: number[] = [];
    for (let i=0; i<indices.length; i+=3) {
        let face = [verts[indices[i]], verts[indices[i+1]], verts[indices[i+2]]]

        let tangent = computeTangent(face[0], face[1], face[2]);
        face[0].tangent = tangent;
        face[1].tangent = tangent;
        face[2].tangent = tangent;

        data.push(...face.flatMap(v => v.flatten()));
    }
    return new Float32Array(data);
}

function getBaseTextureIndex(struct: GltfStruct, node: GltfStruct['nodes'][0]): number | undefined {
    if (node.mesh == undefined) {
        return undefined;
    }
    let mesh = struct.meshes[node.mesh];
    let primitive = mesh.primitives[0]; // we only use the first primitive
    let material = struct.materials[primitive.material];
    let textureIndex = material?.pbrMetallicRoughness?.baseColorTexture?.index;
    return textureIndex;
}

function getTransform(translation?: [number, number, number], rotation?: [number, number, number, number], scale?: [number, number, number]): Mat4 {
    return Mat4.transform(
        new Vec3(...(translation ?? [0, 0, 0])),
        new Quat(...(rotation ?? [0, 0, 0, 1])).toIntrinsic(),
        new Vec3(...(scale ?? [1, 1, 1])),
    );
}

export async function parseGltfAssets(path: GltfPath, struct: GltfStruct, assets: Assets): Promise<GltfAssets> {
    let split = path.split("/");
    split.pop();
    let dir = split.join("/");

    let buffers: ArrayBuffer[] = [];
    for (let b of struct.buffers) {
        let buffer = await assets.fetchFileBinary(`/${dir}/${b.uri}`);
        buffers.push(buffer);
    }

    let imageData: string[] = [];
    for (let i of struct.images ?? []) {
        let file = await assets.fetchFileBase64(`/${dir}/${i.uri}`);
        imageData.push(file);
    }

    let meshes: Mesh[] = [];
    for (let m of struct.meshes) {
        let indices = getElementList(struct, buffers, m.primitives[0].indices) as number[];
        let pos = getElementList(struct, buffers, m.primitives[0].attributes.POSITION) as Vec3[];
        let uv = getElementList(struct, buffers, m.primitives[0].attributes.TEXCOORD_0) as Vec2[];
        let normal = getElementList(struct, buffers, m.primitives[0].attributes.NORMAL) as Vec3[];
        let color = m.primitives[0].attributes.COLOR_0 == undefined ? undefined : getElementList(struct, buffers, m.primitives[0].attributes.COLOR_0) as (Vec3 | Vec4)[];
        let tangent = m.primitives[0].attributes.TANGENT == undefined ? undefined : getElementList(struct, buffers, m.primitives[0].attributes.TANGENT) as Vec4[];
        
        let data = buildVertexBuffer(indices, pos, uv, normal, color, tangent);
        let mesh: Mesh = {
            path: `:${path}/${m.name}`,
            data: data,
            size: data.length / MESH_STRIDE,
            stride: MESH_STRIDE,
        };
        meshes.push(mesh);
    }

    let colliders: Collider[] = [];
    for (let mesh of meshes) {
        colliders.push(generateCollider(mesh.path, mesh.data));
    }

    let textures: Texture[] = [];
    for (let [i, image] of (struct.images ?? []).entries()) {
        let texture = await parseTexturePNGJPG(`:${path}/${image.name}`, imageData[i]);
        textures.push(texture);
    }

    let materials: Material[] = [];
    for (let mat of struct.materials) {
        let material: Material = {
            path: `:${path}/${mat.name}`,
            base: Vec4.splat(1),
            ambient: Vec3.splat(0.1),
            diffuse: Vec3.splat(0.6),
            specular: Vec3.splat(0.3),
            specular_exponent: 32,
            diffuse_map: undefined,
            normal_map: undefined,
            roughness_map: undefined,
            specular_map: undefined,
        };

        if (mat.pbrMetallicRoughness?.baseColorFactor != undefined) {
            let col = mat.pbrMetallicRoughness.baseColorFactor;
            if (col.length < 4) col.push(1.0);
            material.base = new Vec4(...col);
        }
        if (mat.extensions?.KHR_materials_specular?.specularColorFactor != undefined) {
            let col = mat.extensions.KHR_materials_specular.specularColorFactor;
            material.specular = new Vec3(...col);
        }
        if (mat.pbrMetallicRoughness?.roughnessFactor != undefined) {
            let r = clamp(mat.pbrMetallicRoughness.roughnessFactor, 0.04, 1.0);
            let a2 = Math.pow(r, 4);
            let exp = 0.5/a2 - 2.0;
            material.specular_exponent = clamp(exp, 1, 2048);
        } else {
            // implicit roughness 1 if ommited
            material.specular_exponent = 1;
        }
        if (mat.pbrMetallicRoughness?.baseColorTexture?.index != undefined) material.diffuse_map = textures[mat.pbrMetallicRoughness.baseColorTexture.index];
        if (mat.normalTexture?.index != undefined) material.normal_map = textures[mat.normalTexture.index];
        if (mat.pbrMetallicRoughness?.metallicRoughnessTexture?.index != undefined) material.roughness_map = textures[mat.pbrMetallicRoughness.metallicRoughnessTexture.index];
        if (mat.extensions?.KHR_materials_specular?.specularTexture?.index != undefined) material.specular_map = textures[mat.extensions.KHR_materials_specular.specularTexture.index];

        materials.push(material);
    }

    let gltfAssets: GltfAssets = {
        path,
        struct,
        meshes,
        colliders,
        textures,
        materials,
    };
    return gltfAssets;
}

export function buildGltfScene(gltfAssets: GltfAssets): GltfScene {
    let objects: Object[] = [];
    let lights: PointLight[] = [];
    let cameras: Camera[] = [];
    for (let node of gltfAssets.struct.nodes) {
        if (node.extensions?.KHR_lights_punctual?.light != undefined) {
            if (gltfAssets.struct.extensions?.KHR_lights_punctual?.lights?.[node.extensions?.KHR_lights_punctual.light].type != "point") {
                continue;
            }
            let light: PointLight = {
                pos: new Vec3(),
                diffuse: Vec3.splat(1.0),
                specular: Vec3.splat(1.0),
                falloff_constant: 1.0,
                falloff_linear: 0.0,
                falloff_exponential: 0.0,
            };

            let l = gltfAssets.struct.extensions?.KHR_lights_punctual?.lights?.[node.extensions?.KHR_lights_punctual.light];
            if (node.translation) light.pos = new Vec3(...node.translation);
            if (l.color) {
                light.diffuse = new Vec3(...l.color);
                light.specular = new Vec3(...l.color);
            }
            // todo: intensity
            lights.push(light);

            // to keep nodes index in sync with objects index
            let dummy = new Object()
            dummy.name = "dummy";
            objects.push(dummy);

        } else if (node.camera != undefined) {
            if (gltfAssets.struct.cameras?.[node.camera].type != "perspective") {
                continue;
            }

            let camera = new Camera();
            camera.model = getTransform(node.translation, node.rotation, node.scale);

            let c = gltfAssets.struct.cameras?.[node.camera];
            if (c?.perspective?.aspectRatio) camera.aspect = c?.perspective?.aspectRatio;
            if (c?.perspective?.yfov) camera.fov = c?.perspective?.yfov * camera.aspect;
            if (c?.perspective?.znear) camera.near = c?.perspective?.znear;
            if (c?.perspective?.zfar) camera.far = c?.perspective?.zfar;
            camera.updateMatrices();
            cameras.push(camera);

            // to keep nodes index in sync with objects index
            let dummy = new Object()
            dummy.name = "dummy";
            objects.push(dummy);

        } else {
            let obj = new Object();
            obj.name = node.name;
            obj.model = getTransform(node.translation, node.rotation, node.scale);

            if (node.mesh != undefined) {
                obj.mesh = gltfAssets.meshes[node.mesh];
                obj.collider = gltfAssets.colliders[node.mesh];
            }

            const textureIndex = getBaseTextureIndex(gltfAssets.struct, node);
            if (textureIndex != undefined) {
                obj.frag.textures = [gltfAssets.textures[textureIndex]];
            }

            objects.push(obj);
        }
    }

    for (let i=0; i<gltfAssets.struct.nodes.length; i++) {
        for (let j of gltfAssets.struct.nodes[i].children ?? []) {
            objects[j].parent = objects[i];
        }
    }
    objects = objects.filter(o => o.name != "dummy");

    let gltfScene: GltfScene = {
        assets: gltfAssets,
        objects,
        lights,
        cameras,
    };
    return gltfScene;
}