import type { BuiltinTextureLabel, Shader, Texture } from "./assets";
import type { Params } from "./params";
import { defaultFragShader, defaultPostShader, defaultTexture, defaultVertShader } from "./raw_assets";
import { Uniforms } from "./uniforms";
import { Vec4 } from "./vec";

export type StageType = "vert" | "frag" | "post";

export type VertShaderStage = {
    name: string;
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    params: Params;
};

export type FragShaderStage = {
    name: string;
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: (Texture | BuiltinTextureLabel)[];
    params: Params;
};

export type PostShaderStage = {
    name: string;
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: Texture[];
    params: Params;
};

export function getDefaultVertShaderStage(): VertShaderStage {
    return {
        name: "default",
        type: "vert",
        shader: defaultVertShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
        ]),
    };
}

export function getDefaultFragShaderStage(): FragShaderStage {
    return {
        name: "default",
        type: "frag",
        shader: defaultFragShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: [defaultTexture],
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
            ["textures", "texture[]"],
        ]),
    };
}

export function getDefaultPostShaderStage(): PostShaderStage {
    return {
        name: "default",
        type: "post",
        shader: defaultPostShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: [],
        params: new Map([
            ["shader", "shader"],
            ["config", "vec4"],
            ["textures", "texture[]"],
        ]),
    };
}
