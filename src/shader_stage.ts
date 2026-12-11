import type { BuiltinTextureLabel, Shader, Texture } from "./assets";
import { defaultFragShader, defaultPostShader, defaultTexture, defaultVertShader } from "./raw_assets";
import { Uniforms } from "./uniforms";
import { Vec4 } from "./vec";

export type StageType = "vert" | "frag" | "post";

export type VertShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
};

export type FragShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: (Texture | BuiltinTextureLabel)[];
};

export type PostShaderStage = {
    type: StageType;
    shader: Shader;
	uniforms: Uniforms;
    config: Vec4;
    textures: Texture[];
};

export function getDefaultVertShaderStage(): VertShaderStage {
    return {
        type: "vert",
        shader: defaultVertShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
    };
}

export function getDefaultFragShaderStage(): FragShaderStage {
    return {
        type: "frag",
        shader: defaultFragShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: [defaultTexture]
    };
}

export function getDefaultPostShaderStage(): PostShaderStage {
    return {
        type: "post",
        shader: defaultPostShader,
        uniforms: new Uniforms(),
        config: new Vec4(),
        textures: []
    };
}
