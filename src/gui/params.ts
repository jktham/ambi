import type { Assets, BuiltinTextureLabel, Collider, Mesh, MeshPath, Shader, ShaderPath, Texture, TexturePath } from "../assets/assets";
import type { Engine } from "../game/engine";
import { meshPaths, shaderAssets, shaderPaths, texturePaths } from "./constants";
import type { Object } from "../game/object";
import type { Scene } from "../game/scene";
import { type FragShaderStage, type PostShaderStage, type VertShaderStage } from "../render/shader_stage";
import { Uniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4, type N16 } from "../lib/vec";

export type ParamValuePrimitive = string | number | boolean | Vec2 | Vec3 | Vec4 | Mat4 | Texture | BuiltinTextureLabel | Mesh | Shader | Collider | undefined;
export type ParamValue = ParamValuePrimitive | ParamValuePrimitive[];

export type ParamTypePrimitive = "string" | "number" | "boolean" | "vec2" | "vec3" | "vec4" | "mat4" | "texture" | "mesh" | "shader" | "collider";
export type ParamType = ParamTypePrimitive | `${ParamTypePrimitive}[]` | `${ParamTypePrimitive}?`;
export type Params = Map<string, ParamType>;

export type ParamTarget = Object | Scene | VertShaderStage | FragShaderStage | PostShaderStage | Uniforms;
export type ParamTargetType = "object" | "scene" | "vert" | "frag" | "post" | "vert_uniforms" | "frag_uniforms" | "post_uniforms";

export type ParamParent = Object | Scene;
export type ParamParentType = "object" | "scene";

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
        throw new Error(`unexpected undefined ${type}`);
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
            if (typeof val == "string" && val.startsWith("$")) {
                return val as BuiltinTextureLabel;
            }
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
            throw new Error(`unknown type ${type}`);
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
        throw new Error(`unexpected undefined ${type}`);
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
            if (str.startsWith("$")) {
                return str as BuiltinTextureLabel;
            }
            if (!texturePaths.includes(str as TexturePath)) {
                return await assets.loadTexture("error.png");
            }
            return await assets.loadTexture(str as TexturePath);
        }
        case "mesh": {
            if (!meshPaths.includes(str as MeshPath)) {
                return await assets.loadMesh("error.obj");
            }
            return await assets.loadMesh(str as MeshPath);
        }
        case "shader": {
            if (!shaderPaths.includes(str as ShaderPath)) {
                throw new Error(`unknown shader ${str}`); // cant recover, should be impossible via preset select
            }
            return await assets.loadShader(str as ShaderPath);
        }
        case "collider": {
            if (!meshPaths.includes(str as MeshPath)) {
                return await assets.loadCollider("cube.obj");
            }
            return await assets.loadCollider(str as MeshPath);
        }
        default: {
            throw new Error(`unknown type ${type}`);
        }
    }
}

/** get a field by dot separated path, e.g. "material.ambient" */
export function getField(obj: ParamTarget, field: string): ParamValue {
    try {
        return field.split(".").reduce((o: any, k) => o[k], obj);
    } catch(e) {
        throw new Error(`no field ${field} in ${obj}`);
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
        throw new Error(`no field ${field} in ${obj}`);
    }
}

/** this is some bullshit */
export async function updateParent(engine: Engine, parent: ParamParent, parentType: ParamParentType, target: ParamTarget, targetType: ParamTargetType, val: ParamValue, field: string, type: ParamType) {
    if (parentType == "object") {
        let p = parent as Object;

        if (type == "shader") {
            if (targetType == "vert") {
                let newUniforms = new (shaderAssets.get(p.vert.shader.path)?.[0] ?? Uniforms)();
                if (p.vert.uniforms.name != newUniforms.name) p.vert.uniforms = newUniforms;
            } else if (targetType == "frag") {
                let newUniforms = new (shaderAssets.get(p.frag.shader.path)?.[0] ?? Uniforms)();
                if (p.frag.uniforms.name != newUniforms.name) p.frag.uniforms = newUniforms;
                let newTextures = await Promise.all((shaderAssets.get(p.frag.shader.path)?.[1] ?? []).map(t => engine.assets.loadTexture(t as TexturePath)));
                if (p.frag.textures.length != newTextures.length) p.frag.textures = newTextures;
            }
        }

        if (["shader", "texture[]", "mesh"].includes(type)) {
            p.reload = true;
        } else {
            p.update = true;
        }
    }

    if (parentType == "scene") {
        let p = parent as Scene;

        if (type == "shader") {
            if (targetType == "post") {
                let newUniforms = new (shaderAssets.get(p.post.shader.path)?.[0] ?? Uniforms)();
                if (p.post.uniforms.name != newUniforms.name) p.post.uniforms = newUniforms;
                let newTextures = await Promise.all((shaderAssets.get(p.post.shader.path)?.[1] ?? []).map(t => engine.assets.loadTexture(t as TexturePath)));
                if (p.post.textures.length != newTextures.length)p.post.textures = newTextures;
            }
        }
        
        if (targetType == "scene") {
            await engine.setScene(p);
        } else {
            await engine.setPost(p.post);
        }
    }
}
