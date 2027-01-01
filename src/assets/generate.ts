import { Bbox } from "../game/bbox";
import { Vec2, Vec3 } from "../lib/vec";
import { type Font, type Mesh, type MeshLabel, type Collider } from "./assets";
import { Vertex } from "./parse";
import { MESH_STRIDE } from "./constants";

/** returns 2d list of vertex positions from full mesh array */
export function generateCollider(path: MeshLabel, mesh: Float32Array): Collider {
    let data: [Vec3, Vec3, Vec3][] = [];
    for (let i=0; i<mesh.length; i+=MESH_STRIDE*3) {
        let v0 = new Vertex([...mesh.slice(i, i + MESH_STRIDE)]);
        let v1 = new Vertex([...mesh.slice(i + MESH_STRIDE, i + 2*MESH_STRIDE)]);
        let v2 = new Vertex([...mesh.slice(i + 2*MESH_STRIDE, i + 3*MESH_STRIDE)]);
        data.push([v0.pos, v1.pos, v2.pos]);
    }
    let collider: Collider = {
        path,
        bbox: generateBbox(mesh),
        triangles: data,
        size: data.length,
    };
    return collider;
}

/** returns min/max of vertex positions */
export function generateBbox(mesh: Float32Array): Bbox {
    let min = new Vec3(Infinity, Infinity, Infinity);
    let max = new Vec3(-Infinity, -Infinity, -Infinity);

    for (let i=0; i<mesh.length; i+=MESH_STRIDE) {
        let v = new Vertex([...mesh.slice(i, i+MESH_STRIDE)]).pos;
        min.x = Math.min(min.x, v.x);
        min.y = Math.min(min.y, v.y);
        min.z = Math.min(min.z, v.z);
        max.x = Math.max(max.x, v.x);
        max.y = Math.max(max.y, v.y);
        max.z = Math.max(max.z, v.z);
    }

    return new Bbox([min, max]);
}

/** generate quads per character with uv coords matching font atlas texture */
export function generateTextMesh(path: MeshLabel, font: Font, text: string, font_size: number = 1, align: "left" | "center" | "right" = "left"): Mesh {
    let cursor = new Vec2(0, -font.base);
    let scale = 1.0 / font.line_height * font_size;

    // generate quads
    let line = 0;
    let line_widths = [];
    let lines: [Vertex, Vertex, Vertex, Vertex][][] = [];
    for (let i=0; i<text.length; i++) {
        let c = text.charCodeAt(i);
        let next = text.charCodeAt(i+1);

        // line break
        if (c == 10) {
            cursor.x = 0;
            cursor.y -= font.line_height;
            line++;
            continue;
        }

        let char = font.chars.find(ch => ch.id == c);

        if (!char) {
            console.warn(`unknown char ${c}`);
            continue;
        }

        let top_left = new Vertex();
        let top_right = new Vertex();
        let bottom_left = new Vertex();
        let bottom_right = new Vertex();

        top_left.pos = new Vec3(cursor.x + char.offset.x, cursor.y + font.base - char.offset.y, 0);
        top_right.pos = top_left.pos.add(new Vec3(char.size.x, 0, 0));
        bottom_left.pos = top_left.pos.add(new Vec3(0, -char.size.y, 0));
        bottom_right.pos = top_left.pos.add(new Vec3(char.size.x, -char.size.y, 0));

        for (let v of [bottom_left, bottom_right, top_left, top_right]) {
            v.pos = v.pos.mul(scale);
        }

        top_left.uv = new Vec2(char.pos.x, char.pos.y);
        top_right.uv = top_left.uv.add(new Vec2(char.size.x, 0));
        bottom_left.uv = top_left.uv.add(new Vec2(0, char.size.y));
        bottom_right.uv = top_left.uv.add(new Vec2(char.size.x, char.size.y));

        for (let v of [bottom_left, bottom_right, top_left, top_right]) {
            v.uv = v.uv.div(font.resolution);
            v.uv.y = 1.0 - v.uv.y;
        }

        while (lines.length < line + 1) {
            lines.push([]);
        }
        lines[line].push([bottom_left, bottom_right, top_left, top_right]);

        if (next) {
            let kerning = font.kernings.find(k => k.first == c && k.second == next);
            if (kerning) {
                cursor.x += kerning.amount;
            }
        }
        cursor.x += char.advance;

        while (line_widths.length < line + 1) {
            line_widths.push(0);
        }
        line_widths[line] = cursor.x;
    }

    // adjust alignment
    for (let [i, line] of lines.entries()) {
        for (let quad of line) {
            for (let vert of quad) {
                if (align == "center") {
                    vert.pos.x -= line_widths[i] / 2.0 * scale;
                } else if (align == "right") {
                    vert.pos.x -= line_widths[i] * scale;
                }
            }
        }
    }

    // triangulate quads
    let verts: number[][] = [];
    for (let line of lines) {
        for (let [bottom_left, bottom_right, top_left, top_right] of line) {
            verts.push(bottom_left.flatten());
            verts.push(top_right.flatten());
            verts.push(top_left.flatten());
            
            verts.push(bottom_left.flatten());
            verts.push(bottom_right.flatten());
            verts.push(top_right.flatten());
        }
    }
    
    let mesh: Mesh = {
        path,
        data: new Float32Array(verts.flat()),
        size: verts.flat().length / MESH_STRIDE,
        stride: MESH_STRIDE,
    };
    return mesh;
};