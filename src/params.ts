import type { Assets, Mesh, MeshPath, Shader, ShaderPath, Texture, TexturePath } from "./assets";
import type { Engine } from "./engine";
import type { Object } from "./object";
import type { Scene } from "./scene";
import type { FragShaderStage, PostShaderStage, VertShaderStage } from "./shader_stage";
import { Uniforms } from "./uniforms";
import { Vec2, Vec3, Vec4 } from "./vec";

export type ParamValuePrimitive = string | number | boolean | Vec2 | Vec3 | Vec4 | Texture | Mesh | Shader;
export type ParamValue = ParamValuePrimitive | ParamValuePrimitive[];

export type ParamTypePrimitive = "string" | "number" | "boolean" | "vec2" | "vec3" | "vec4" | "texture" | "mesh" | "shader";
export type ParamType = ParamTypePrimitive | `${ParamTypePrimitive}[]`;
export type Params = Map<string, ParamType>;

export type ParamParent = Object | Scene | VertShaderStage | FragShaderStage | PostShaderStage | Uniforms;
export type ParamParentType = "object" | "scene" | "vert" | "frag" | "post" | "vert_uniforms" | "frag_uniforms" | "post_uniforms";

export function serializeParam(val: ParamValue, type: ParamType): string {
    if (type.endsWith("[]")) {
        let strs = val as string[];
        return `[${strs.map(s => serializeParam(s, type.slice(0, -2) as ParamType)).join("; ")}]`;
    }
    
    switch (type) {
        case "string": {
            let v = val as string;
            return v;
        }
        case "number": {
            let v = val as string;
            return v;
        }
        case "boolean": {
            let v = val as string;
            return v;
        }
        case "vec2": {
            let v = val as Vec2;
            return `(${v.x}, ${v.y})`;
        }
        case "vec3": {
            let v = val as Vec3;
            return `(${v.x}, ${v.y}, ${v.z})`;
        }
        case "vec4": {
            let v = val as Vec4;
            return `(${v.x}, ${v.y}, ${v.z}, ${v.w})`;
        }
        case "texture": {
            let v = val as Texture;
            return v.path;
        }
        case "mesh": {
            let v = val as Mesh;
            return v.path;
        }
        case "shader": {
            let v = val as Shader;
            return v.path;
        }
        default: {
            throw new Error(`unknown type ${type}`);
        }
    }
}

export async function deserializeParam(str: string, type: ParamType, assets: Assets): Promise<ParamValue> {
    if (type.endsWith("[]")) {
        let vals = str.slice(1, -1).split(";").map(s => deserializeParam(s.trim(), type.slice(0, -2) as ParamType, assets));
        return await Promise.all(vals) as ParamValuePrimitive[];
    }

    switch (type) {
        case "string": {
            return str;
        }
        case "number": {
            return Number(str);
        }
        case "boolean": {
            return Boolean(str);
        }
        case "vec2": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            return new Vec2(vals[0], vals[1]);
        }
        case "vec3": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            return new Vec3(vals[0], vals[1], vals[2]);
        }
        case "vec4": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            return new Vec4(vals[0], vals[1], vals[2], vals[3]);
        }
        case "texture": {
            return await assets.loadTexture(str as TexturePath);
        }
        case "mesh": {
            return await assets.loadMesh(str as MeshPath);
        }
        case "shader": {
            return await assets.loadShader(str as ShaderPath);
        }
        default: {
            throw new Error(`unknown type ${type}`);
        }
    }
}

/** get a field by dot separated path, e.g. "material.ambient" */
export function getField(obj: ParamParent, field: string): ParamValue {
    try {
        return field.split(".").reduce((o: any, k) => o[k], obj);
    } catch(e) {
        throw new Error(`no field ${field} in ${obj}`);
    }
}

/** set a field by dot separated path, e.g. "material.ambient" */
export function setField(obj: ParamParent, field: string, val: ParamValue) {
    try {
        let keys = field.split(".");
        let last = keys.pop()!;
        let target = keys.reduce((o: any, k) => o[k], obj);
        target[last] = val;
    } catch(e) {
        throw new Error(`no field ${field} in ${obj}`);
    }
}

export function updateParent(engine: Engine, obj: ParamParent, objType: ParamParentType, val: ParamValue, field: string, type: ParamType) {
    if (["object", "vert", "frag", "vert_uniforms", "frag_uniforms"].includes(objType)) {
        let o = obj as Object;
        o.reload = true; // todo: decide if reload necessary somehow
        o.update = true;
    }
    if (["post", "post_uniforms"].includes(objType)) {
        let p = obj as PostShaderStage;
        p.uniforms = new Uniforms(); // todo: set based on shader
        p.textures = [];
        engine.setPost(p);
    }
    if (["scene"].includes(objType)) {
        let s = obj as Scene;
        engine.setScene(s);
    }
}
