import type { Assets, BuiltinTextureLabel, Collider, Mesh, MeshPath, Shader, ShaderPath, Texture, TexturePath } from "../assets/assets";
import type { Object } from "../game/object";
import type { Scene } from "../game/scene";
import { type FragShaderStage, type PostShaderStage, type VertShaderStage } from "../render/shader_stage";
import { Uniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4, type N16 } from "../lib/vec";

export type ParamValuePrimitive = string | number | boolean | Vec2 | Vec3 | Vec4 | Mat4 | Texture | BuiltinTextureLabel | Mesh | Shader | Collider | undefined;
export type ParamValue = ParamValuePrimitive | ParamValuePrimitive[];

export type ParamTypePrimitive = "string" | "number" | "boolean" | "vec2" | "vec3" | "vec4" | "mat4" | "texture" | "mesh" | "shader" | "collider";
export type ParamType = ParamTypePrimitive | `${ParamTypePrimitive}[]` | `${ParamTypePrimitive}?`;

/** do nothing, update buffers, or reload assets/scene from scratch */
export type ParamUpdateAction = "none" | "update" | "reload";
export type Params = Map<string, [ParamType, ParamUpdateAction]>;

export type ParamTarget = Object | Scene | VertShaderStage | FragShaderStage | PostShaderStage | Uniforms;
export type ParamTargetType = "object" | "scene" | "vert" | "frag" | "post" | "vert_uniforms" | "frag_uniforms" | "post_uniforms";

export function serializeParam(val: ParamValue, type: ParamType): string {
    if (type.endsWith("[]")) {
        let strs = val as string[];
        return `[${strs.map(s => serializeParam(s, type.slice(0, -2) as ParamType)).join("; ")}]`;
    }
    if (type.endsWith("?")) {
        if (val == undefined) {
            return "undefined";
        } else {
            return serializeParam(val, type.slice(0, -1) as ParamType);
        }
    }

    if (val == undefined) {
        throw new Error(`params: unexpected undefined ${type}`);
    }
    
    switch (type) {
        case "string": {
            let v = val as string;
            return v;
        }
        case "number": {
            let v = val as number;
            return v.toString();
        }
        case "boolean": {
            let v = val as boolean;
            return v.toString();
        }
        case "vec2": {
            let v = val as Vec2;
            return `(${v.data.join(", ")})`;
        }
        case "vec3": {
            let v = val as Vec3;
            return `(${v.data.join(", ")})`;
        }
        case "vec4": {
            let v = val as Vec4;
            return `(${v.data.join(", ")})`;
        }
        case "mat4": {
            let v = val as Mat4;
            return `(${v.data.join(", ")})`;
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
        case "collider": {
            let v = val as Collider;
            return v.path;
        }
        default: {
            throw new Error(`params: unknown type ${type}`);
        }
    }
}

export async function deserializeParam(str: string, type: ParamType, assets: Assets): Promise<ParamValue> {
    if (type.endsWith("[]")) {
        let vals = str.slice(1, -1).split(";").map(s => deserializeParam(s.trim(), type.slice(0, -2) as ParamType, assets));
        return await Promise.all(vals) as ParamValuePrimitive[];
    }
    if (type.endsWith("?")) {
        if (str == "undefined") {
            return undefined;
        } else {
            return await deserializeParam(str, type.slice(0, -1) as ParamType, assets);
        }
    }

    if (str == "undefined") {
        throw new Error(`params: unexpected undefined ${type}`);
    }

    switch (type) {
        case "string": {
            return str;
        }
        case "number": {
            return Number(str);
        }
        case "boolean": {
            return str == "true" ? true : false;
        }
        case "vec2": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            if (vals.length != 2) {
                return new Vec2();
            }
            return new Vec2(...vals);
        }
        case "vec3": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            if (vals.length != 3) {
                return new Vec3();
            }
            return new Vec3(...vals);
        }
        case "vec4": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            if (vals.length != 4) {
                return new Vec4();
            }
            return new Vec4(...vals);
        }
        case "mat4": {
            let vals = str.slice(1, -1).split(",").map(s => Number(s.trim()));
            if (vals.length != 16) {
                return new Mat4();
            }
            return new Mat4(vals as N16);
        }
        case "texture": {
            try {
                return await assets.loadTexture(str as TexturePath);
            } catch(e) {
                console.error(e);
                console.warn("params: falling back to texture error.png");
                return await assets.loadTexture("textures/error.png");
            }
        }
        case "mesh": {
            try {
                return await assets.loadMesh(str as MeshPath);
            } catch(e) {
                console.error(e);
                console.warn("params: falling back to mesh error.obj");
                return await assets.loadMesh("meshes/error.obj");
            }
        }
        case "shader": {
            try {
                return await assets.loadShader(str as ShaderPath);
            } catch(e) {
                console.error(e);
                throw new Error(`invalid shader ${str}`); // cant recover to a default
            }
        }
        case "collider": {
            try {
                return await assets.loadCollider(str as MeshPath);
            } catch(e) {
                console.error(e);
                console.warn("params: falling back to collider cube.obj");
                return await assets.loadCollider("meshes/cube.obj");
            }
        }
        default: {
            throw new Error(`params: unknown type ${type}`);
        }
    }
}

/** get a field by dot separated path, e.g. "material.ambient" */
export function getField(obj: ParamTarget, field: string): ParamValue {
    try {
        return field.split(".").reduce((o: any, k) => o[k], obj);
    } catch(e) {
        throw new Error(`params: no field ${field} in ${obj}`);
    }
}

/** set a field by dot separated path, e.g. "material.ambient" */
export function setField(obj: ParamTarget, field: string, val: ParamValue) {
    try {
        let keys = field.split(".");
        let last = keys.pop()!;
        let target = keys.reduce((o: any, k) => o[k], obj);
        target[last] = val;
    } catch(e) {
        throw new Error(`params: no field ${field} in ${obj}`);
    }
}
