import type { BuiltinTextureLabel, Shader, Texture } from "../assets/assets";
import type { Params } from "../gui/params";
import { defaultFragShader, defaultPostShader, defaultTexture, defaultVertShader } from "../assets/constants";
import { Uniforms } from "./uniforms";
import { Vec4 } from "../lib/vec";

export type StageType = "vert" | "frag" | "post";

export type VertShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    params: Params;
};

export type FragShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: (Texture | BuiltinTextureLabel)[];
    params: Params;
};

export type PostShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: Texture[];
    params: Params;
};

export function getDefaultVertShaderStage(): VertShaderStage {
    return {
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
