import { Scene } from "../game/scene";
import { Object } from "../game/object";
import { PhongUniforms } from "../render/uniforms";
import { Mat4, Vec2, Vec3, Vec4 } from "../lib/vec";
import type { Player } from "../game/player";
import type { Assets } from "../assets/assets";

export class DebugDisplacementScene extends Scene {
    constructor() {
        super();

        this.name = "dbg_displacement";
        this.spawnPos = new Vec3(0, 0, 5);

        this.preload = {
            shaders: ["world/phong_material.frag.wgsl", "world/displacement.vert.wgsl", "world/skybox.frag.wgsl", "world/phong.frag.wgsl"],
            textures: ["materials/brick.jpg", "materials/brick_normal.jpg", "materials/brick_roughness.jpg", "materials/brick_specular.jpg", "materials/brick_displacement.jpg", "default.png"],
            meshes: ["grid400.obj", "uvsphere400.obj", "cube.obj", "quad.obj"],
            materials: ["test_mat.mtl"],
        };
    }
    
    async init(assets: Assets) {
        let material = await assets.loadMaterial("test_mat.mtl");

        let obj = new Object();
        obj.name = "grid_flat";
        obj.tags = ["circleLight"];
        obj.model = Mat4.transform(new Vec3(-6, -3, 0), new Vec3(), 2);
        obj.mesh = await assets.loadMesh("grid400.obj");
        obj.vert.shader = await assets.loadShader("world/displacement.vert.wgsl");
        obj.vert.textures = [
            await assets.loadTexture("colors/gray.png")
        ];
        obj.vert.config.x = 1; // displacement scale
        obj.frag.textures = [
            await assets.loadTexture(material.diffuse_map!), 
            await assets.loadTexture(material.normal_map!), 
            await assets.loadTexture(material.roughness_map!), 
            await assets.loadTexture(material.specular_map!)
        ];
        obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
        obj.frag.uniforms = new PhongUniforms();
        (obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
        this.objects.push(obj);

        obj = new Object();
        obj.name = "grid_brick";
        obj.tags = ["circleLight"];
        obj.model = Mat4.transform(new Vec3(0, -3, 0), new Vec3(), 2);
        obj.mesh = await assets.loadMesh("grid400.obj");
        obj.vert.shader = await assets.loadShader("world/displacement.vert.wgsl");
        obj.vert.textures = [
            await assets.loadTexture("materials/brick_displacement.jpg")
        ];
        obj.vert.config.x = 0.05; // displacement scale
        obj.frag.textures = [
            await assets.loadTexture(material.diffuse_map!), 
            await assets.loadTexture(material.normal_map!), 
            await assets.loadTexture(material.roughness_map!), 
            await assets.loadTexture(material.specular_map!)
        ];
        obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
        obj.frag.uniforms = new PhongUniforms();
        (obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
        this.objects.push(obj);

        obj = new Object();
        obj.name = "sphere_brick";
        obj.tags = ["circleLight"];
        obj.model = Mat4.transform(new Vec3(6, -3, 0), new Vec3(), 1);
        obj.mesh = await assets.loadMesh("uvsphere400.obj");
        obj.vert.shader = await assets.loadShader("world/displacement.vert.wgsl");
        obj.vert.textures = [
            await assets.loadTexture("materials/brick_displacement.jpg")
        ];
        obj.vert.config.x = 0.1; // displacement scale
        obj.uv_scale = new Vec2(4, 2);
        obj.frag.textures = [
            await assets.loadTexture(material.diffuse_map!), 
            await assets.loadTexture(material.normal_map!), 
            await assets.loadTexture(material.roughness_map!), 
            await assets.loadTexture(material.specular_map!)
        ];
        obj.frag.shader = await assets.loadShader("world/phong_material.frag.wgsl");
        obj.frag.uniforms = new PhongUniforms();
        (obj.frag.uniforms as PhongUniforms).material.specular = Vec3.splat(0.6);
        this.objects.push(obj);


        obj = new Object();
        obj.name = "skybox";
        obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 20);
        obj.mesh = await assets.loadMesh("cube.obj");
        obj.frag.textures = [await assets.loadTexture("default.png")];
        obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
        obj.frag.shader = await assets.loadShader("world/skybox.frag.wgsl");
        obj.z = 1000.0;
        this.objects.push(obj);

        obj = new Object();
        obj.name = "floor";
        obj.model = Mat4.transform(new Vec3(0, -5, 0), new Vec3(), 10);
        obj.mesh = await assets.loadMesh("quad.obj");
        obj.frag.textures = [await assets.loadTexture("default.png")];
        obj.color = new Vec4(0.8, 0.8, 0.8, 1.0);
        obj.frag.shader = await assets.loadShader("world/phong.frag.wgsl");
        obj.frag.uniforms = new PhongUniforms();
        obj.z = 900.0;
        this.objects.push(obj);
    }

    async update(time: number, deltaTime: number, player: Player, assets: Assets) {
        let lightOffset = new Vec3(2*Math.cos(time/2), 2, 2*Math.sin(time/2));
        
        for (let obj of this.getObjects("circleLight")) {
            (obj.frag.uniforms as PhongUniforms).light.pos = obj.model.translation().add(lightOffset);
            obj.update = true;
        }

    }
}