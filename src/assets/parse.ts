import { type MaterialPath, type Material, type TexturePath, type FontPath, type Font, type Mesh, type Texture, type ShaderPath, type Shader, type MeshPath, Assets } from "./assets";
import { Vec3, Vec4, Vec2 } from "../lib/vec";
import { MESH_STRIDE } from "./constants";

/** vertex layout helper */
export class Vertex {
	pos: Vec3 = new Vec3();
	normal: Vec3 = new Vec3(0, 0, 1);
	color: Vec4 = Vec4.splat(1);
	uv: Vec2 = new Vec2();
	tangent: Vec3 = new Vec3(1, 0, 0);

	constructor(data?: number[]) {
		if (data) {
			if (data.length != MESH_STRIDE) {
				throw new Error("invalid vertex data");
			}

			this.pos = new Vec3(...data.slice(0, 3));
			this.normal = new Vec3(...data.slice(3, 6));
			this.color = new Vec4(...data.slice(6, 10));
			this.uv = new Vec2(...data.slice(10, 12));
			this.tangent = new Vec3(...data.slice(12, 15));
		}
	}

	flatten(): number[] {
		return [
			this.pos.data,
			this.normal.data,
			this.color.data,
			this.uv.data,
			this.tangent.data,
		].flat()
	}
};

export function parseShader(path: ShaderPath, file: string): Shader {
    let type: "vert" | "frag" | "post" | "any" = "any";
    if (path.includes("world/") && path.includes(".vert")) {
        type = "vert";
    } else if (path.includes("world/") && path.includes(".frag")) {
        type = "frag";
    } else if (path.includes("post/")) {
        type = "post";
    }

    let shader: Shader = {
        path,
        code: file,
        stage: type,
    };
    return shader;
}

export function computeTangent(v0: Vertex, v1: Vertex, v2: Vertex): Vec3 {
        let edge1 = v1.pos.sub(v0.pos);
        let edge2 = v2.pos.sub(v0.pos);
        let duv1 = v1.uv.sub(v0.uv);
        let duv2 = v2.uv.sub(v0.uv);

        let tangent = new Vec3();
        let fract = 1.0 / (duv1.x * duv2.y - duv2.x * duv1.y);

        tangent.x = fract * (duv2.y * edge1.x - duv1.y * edge2.x);
        tangent.y = fract * (duv2.y * edge1.y - duv1.y * edge2.y);
        tangent.z = fract * (duv2.y * edge1.z - duv1.y * edge2.z);

        return tangent.normalize();
}

/** parses .obj file as string, returns flat f32 array of triangulates vertices (pos xyz, normal xyz, color rgba, texcoord uv, tangent xyz) */
export function parseMeshOBJ(path: MeshPath, file: string): Mesh {
    let v: number[][] = []; // vertex pos xyz
    let vc: number[][] = []; // vertex color rgba
    let vn: number[][] = []; // vertex normal xyz
    let vt: number[][] = []; // vertex texcoord uv
    let faces: number[][][] = []; // faces, list of [v1, v2, v3]

    for (let line of file.split(/\r?\n/)) {
        let words = line.split(" ");
        if (words[0] == "v") {
            v.push(words.slice(1, 4).map(w => parseFloat(w)));
            if (words.length == 7) {
                vc.push([words.slice(4, 7).map(w => parseFloat(w)), 1.0].flat());
            } else {
                vc.push([1.0, 1.0, 1.0, 1.0]);
            }

        } else if (words[0] == "vn") {
            vn.push(words.slice(1, 4).map(w => parseFloat(w)));

        } else if (words[0] == "vt") {
            vt.push(words.slice(1, 3).map(w => parseFloat(w)));

        } else if (words[0] == "f") {
            let face: number[][] = [];
            for (let group of words.slice(1)) {
                let indices = group.split("/").map(i => parseInt(i));
                let iv = indices[0];
                let ivc = indices[0];
                let ivn = indices[2];
                let ivt = indices[1];

                let vertex = new Vertex();
                vertex.pos = new Vec3(...v[iv-1]);
                vertex.normal = new Vec3(...vn[ivn-1]);
                vertex.color = new Vec4(...vc[ivc-1]);
                vertex.uv = ivt ? new Vec2(...vt[ivt-1]) : new Vec2(0, 0);
                vertex.tangent = new Vec3(0, 0, 0);

                face.push(vertex.flatten());
            } if (face.length == 3) {
                faces.push(face);
            } else if (face.length > 3) { // we assume convex
                for (let i=2; i<face.length; i++) { // triangulate ngons
                    faces.push([face[0], face[i-1], face[i]]);
                }
            } else {
                console.warn(`invalid mesh face: ${path}, ${face}`);
            }
        }
    }

    // compute tangent as in https://learnopengl.com/Advanced-Lighting/Normal-Mapping
    for (let i = 0; i < faces.length; i++) {
        let v0 = new Vertex(faces[i][0]);
        let v1 = new Vertex(faces[i][1]);
        let v2 = new Vertex(faces[i][2]);

        let tangent = computeTangent(v0, v1, v2);

        v0.tangent = tangent;
        v1.tangent = tangent;
        v2.tangent = tangent;

        faces[i][0] = v0.flatten();
        faces[i][1] = v1.flatten();
        faces[i][2] = v2.flatten();
    }

    let verts = faces.flat(2);
    let mesh: Mesh = {
        path,
        data: new Float32Array(verts),
        size: verts.length / MESH_STRIDE,
        stride: MESH_STRIDE,
    };
    return mesh;
}

/** parse .json mesh file (packed verts array) */
export function parseMeshJSON(path: MeshPath, file: string): Mesh {
    let data = new Float32Array(JSON.parse(file || "[]") as number[]); // should be flat list of vertices (pos xyz, normal xyz, color rgba, texcoord uv, tangent xyz)

    let mesh: Mesh = {
        path,
        data,
        size: data.length / MESH_STRIDE,
        stride: MESH_STRIDE,
    };
    return mesh;
}

/** parse .png or .jpg file (from base64 contents) */
export async function parseTexturePNGJPG(path: TexturePath, file_b64: string): Promise<Texture> {
    let image = new Image();
    image.src = file_b64;
    await image.decode();

    const [width, height] = [image.naturalWidth, image.naturalHeight];
    let canvas = new OffscreenCanvas(width, height);
    let context = canvas.getContext("2d")!;
    context.drawImage(image, 0, 0);
    let imageData = context.getImageData(0, 0, width, height);

    let texture: Texture = {
        path,
        data: imageData.data,
        width,
        height,
    };
    return texture;
}

/** parse .json texture file (3d uint array [r, g, b, a][width][height] 0..=255) */
export function parseTextureJSON(path: TexturePath, file: string): Texture {
    let data = JSON.parse(file || "[]") as number[][][]; // should be [r, g, b, a][width][height] as 0..=255
    if (data[0]?.[0]?.[0] === undefined) {
        throw new Error(`invalid texture data: ${path}`);
    }

    const height = data.length;
    const width = data[0].length;

    let texture: Texture = {
        path,
        data: new Uint8ClampedArray(data.flat(2)),
        width,
        height,
    };
    return texture;
}

/** parse .mtl and return values and textures */
export async function parseMaterialMTL(path: MaterialPath, file: string, assets: Assets): Promise<Material> {
    let material: Material = {
        path,
        base: new Vec4(1, 1, 1, 1),
        ambient: new Vec3(0.1, 0.1, 0.1),
        diffuse: new Vec3(0.6, 0.6, 0.6),
        specular: new Vec3(0.3, 0.3, 0.3),
        specular_exponent: 32,
        diffuse_map: undefined,
        normal_map: undefined,
        roughness_map: undefined,
        specular_map: undefined,
    };
    for (let line of file.split(/\r?\n/)) {
        let words = line.split(" ");
        switch (words[0].toLowerCase()) {
            case "ka": {
                let col = new Vec3(...words.slice(1, 4).map(parseFloat));
                material.ambient = col;
                break;
            }
            case "kd": {
                let col = new Vec3(...words.slice(1, 4).map(parseFloat));
                material.diffuse = col;
                break;
            }
            case "ks": {
                let col = new Vec3(...words.slice(1, 4).map(parseFloat));
                material.specular = col;
                break;
            }
            case "ns": {
                let val = parseFloat(words[1]);
                material.specular_exponent = val;
                break;
            }
            case "d": {
                let val = parseFloat(words[1]);
                material.base.w = val;
                break;
            }
            case "map_kd": {
                let abs = words[1];
                if (!abs.includes("public/")) {
                    console.warn(`diffuse map texture path in mtl does not include "public/": ${path}, ${abs}`);
                    continue;
                }
                let rel = abs.split("public/").slice(1).join("") as TexturePath;
                material.diffuse_map = await assets.loadTexture(rel);
                break;
            }
            case "map_bump": {
                let abs = words[3];
                if (!abs.includes("public/")) {
                    console.warn(`normal map texture path in mtl does not include "public/": ${path}, ${abs}`);
                    continue;
                }
                let rel = abs.split("public/").slice(1).join("") as TexturePath;
                material.normal_map = await assets.loadTexture(rel);
                break;
            }
            case "map_ns": {
                let abs = words[1];
                if (!abs.includes("public/")) {
                    console.warn(`roughness map texture path in mtl does not include "public/": ${path}, ${abs}`);
                    continue;
                }
                let rel = abs.split("public/").slice(1).join("") as TexturePath;
                material.roughness_map = await assets.loadTexture(rel);
                break;
            }
            case "map_ks": {
                let abs = words[1];
                if (!abs.includes("public/")) {
                    console.warn(`specular map texture path in mtl does not include "public/": ${path}, ${abs}`);
                    continue;
                }
                let rel = abs.split("public/").slice(1).join("") as TexturePath;
                material.specular_map = await assets.loadTexture(rel);
                break;
            }
        }
    }
    return material;
}

/** parse font .fnt and return offsets */
export function parseFontFNT(path: FontPath, file: string): Font {
    /** parses list of key=value strings and returns map */
    const parseKV = (pairs: string[]): Map<string, number> => {
        let map = new Map<string, number>();
        for (let pair of pairs) {
            let p = pair.split("=");
            map.set(p[0], parseFloat(p[1]));
        }
        return map;
    }

    let font: Font = {
        path,
        resolution: new Vec2(),
        line_height: 0,
        base: 0,
        chars: [],
        kernings: []
    };

    for (let line of file.split(/\r?\n/)) {
        let words = line.split(/\s+/).filter(w => w != "");
        let kv = parseKV(words.slice(1));
        
        if (words[0] == "common") {
            font.resolution.x = kv.get("scaleW")!;
            font.resolution.y = kv.get("scaleH")!;
            font.line_height = kv.get("lineHeight")!;
            font.base = kv.get("base")!;

        } else if (words[0] == "char") {
            let char = {
                id: kv.get("id")!,
                pos: new Vec2(kv.get("x")!, kv.get("y")!),
                size: new Vec2(kv.get("width")!, kv.get("height")!),
                offset: new Vec2(kv.get("xoffset")!, kv.get("yoffset")!),
                advance: kv.get("xadvance")!,
            };
            font.chars.push(char);

        } else if (words[0] == "kerning") {
            let kerning = {
                first: kv.get("first")!, 
                second: kv.get("second")!, 
                amount: kv.get("amount")!,
            };
            font.kernings.push(kerning);

        }
    }
    return font;
}
