import { type Mesh, type Collider } from "../assets/assets";
import type { Params } from "../gui/params";
import { defaultMesh } from "../assets/constants";
import { FragShaderStage, VertShaderStage } from "../render/shader_stage";
import { Mat4, Vec2, Vec4 } from "../lib/vec";

export type oid = number;

let id_counter: oid = 0;
export function resetIdCounter() {
    id_counter = 0;
}

export class Object {
    /** unique u32 id */
    id: oid;
    /** unique name for debugging */
    name: string = "";
    /** list of non-unique tags for querying */
    tags: string[] = [];
    /** set false to skip draw call */
    visible: boolean = true;
    /** set false to skip collision detection */
    collidable: boolean = true;
    /** set false to skip draw call in shadow pass */
    shadows: boolean = true;
    /** whether to draw in portal_i pass, should be length of scene portals or undefined */
    portal_visible?: boolean[];
    /** set true to update uniform buffers before next frame, use if uniform relevant object properties changed */
    update: boolean = true;
    /** set true to reload object resources before next frame, use if textures or other assets changed */
    reload: boolean = false;

    /** mesh color multiplier, with transparency */
    color: Vec4 = new Vec4(1.0, 1.0, 1.0, 1.0);
    /** mesh to draw */
    mesh: Mesh = defaultMesh;
    /** worldspace transform */
    model: Mat4 = new Mat4();
    /** custom value written to mask framebuffer, for postprocessing pass, u8 [0, 255] */
    mask: number = 0;
    /** 0 = no culling, 1 = backface culling, -1 = frontface culling */
    cull: number = 0;
    /** scaling factor for texture coordinates */
    uv_scale: Vec2 = new Vec2(1.0, 1.0);
    /** used for draw order, lower = closer to camera */
    z: number = 0.0;
    /** sort by player distance and sets fractional part of z index every frame, (0, 1) */
    z_sort: boolean = false;
    /** remaining lifetime in seconds, if defined object is deleted from scene when lifetime reaches 0 */
    lifetime?: number = undefined;
    /** optional parent for relative model transform */
    parent?: Object = undefined;
    
    /** optional collider, bbox for rough, mesh for fine collision detection */
    collider?: Collider = undefined;

    /** shader stages, contain shader, non-base uniforms, textures */
    vert: VertShaderStage = new VertShaderStage();
    frag: FragShaderStage = new FragShaderStage();

    /** user editable params */
    params: Params = new Map([
        ["tags", ["string[]", "none"]],
        ["visible", ["boolean", "none"]],
        ["collidable", ["boolean", "none"]],
        ["shadows", ["boolean", "none"]],
        ["color", ["vec4", "update"]],
        ["mesh", ["mesh", "reload"]],
        ["model", ["mat4", "update"]],
        ["mask", ["number", "none"]],
        ["cull", ["number", "update"]],
        ["uv_scale", ["vec2", "update"]],
        ["z", ["number", "none"]],
        ["z_sort", ["boolean", "none"]],
        ["lifetime", ["number?", "none"]],
        ["collider", ["collider?", "none"]],
    ]);

    constructor() {
        this.id = id_counter;
        id_counter++;
    }

    computeWorldModel(depth: number = 100): Mat4 {
        if (depth <= 0) {
            console.warn(`hit parent traversal limit on ${this.name}`);
            return this.model;
        }
        let model = this.model;
        if (this.parent) {
            model = this.parent.computeWorldModel(depth-1).mul(model);
        }
        return model;
    }

    checkUpdate(depth: number = 100): boolean {
        if (depth <= 0) {
            console.warn(`hit parent traversal limit on ${this.name}`);
            return this.update;
        }
        return this.update || (this.parent?.checkUpdate(depth-1) ?? false);
    }
}
