import type { Shader, Texture } from "../assets/assets";
import type { Params } from "../gui/params";
import { defaultFragShader, defaultPostShader, defaultTexture, defaultVertShader } from "../assets/constants";
import { Uniforms } from "./uniforms";
import { Vec4 } from "../lib/vec";

export type StageType = "vert" | "frag" | "post";

export class VertShaderStage {
    type: StageType = "vert";
    shader: Shader = defaultVertShader;
	uniforms: Uniforms = new Uniforms();
    config: Vec4 = new Vec4();
    textures: Texture[] = [];
    params: Params= new Map([
        ["shader", ["shader", "reload"]],
        ["config", ["vec4", "update"]],
        ["textures", ["texture[]", "reload"]],
    ]);
};

export class FragShaderStage {
    type: StageType = "frag";
    shader: Shader = defaultFragShader;
	uniforms: Uniforms = new Uniforms();
    config: Vec4 = new Vec4();
    textures: Texture[] = [defaultTexture];
    params: Params = new Map([
        ["shader", ["shader", "reload"]],
        ["config", ["vec4", "update"]],
        ["textures", ["texture[]", "reload"]],
    ]);
};

export class PostShaderStage {
    type: StageType = "post";
    shader: Shader = defaultPostShader;
	uniforms: Uniforms = new Uniforms();
    config: Vec4 = new Vec4();
    textures: Texture[] = [];
    params: Params = new Map([
        ["shader", ["shader", "reload"]],
        ["config", ["vec4", "update"]],
        ["textures", ["texture[]", "reload"]],
    ]);
};
