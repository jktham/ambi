import type { Camera } from "../game/camera";
import type { Profiler } from "../lib/profiler";
import { MESH_STRIDE } from "../assets/assets";
import type { Scene } from "../game/scene";
import type { Object } from "../game/object";
import { GlobalUniforms, ObjectUniforms, PostBaseUniforms } from "./uniforms";
import { Mat4, Vec2 } from "../lib/vec";
import { LAYOUT, Resources, type ObjectResources } from "./resources";
import type { PostShaderStage } from "./shader_stage";

/** renderer, handles drawing and high level scene loading */
export class Renderer {
    private canvas: HTMLCanvasElement;
    private context!: GPUCanvasContext; // async init
    private device!: GPUDevice; // async init
    private presentationFormat!: GPUTextureFormat; // async init
    
    private profiler: Profiler;
    resources!: Resources; // async init

    constructor(canvas: HTMLCanvasElement, profiler: Profiler) {
        canvas.width = 960;
        canvas.height = 540;

		this.canvas = canvas;
        this.profiler = profiler;
        // async parts in init() due to navigator.gpu request
    }

    async init() {
        this.device = await this.getGPUDevice();
        [this.context, this.presentationFormat] = this.getContext();
        this.resources = new Resources(this.device, new Vec2(960, 540), 0, this.context.getCurrentTexture());
    }

    // ---- webgpu housekeeping ----

	private async getGPUDevice(): Promise<GPUDevice> {
        try {
            const adapter = await navigator.gpu?.requestAdapter(); // may throw error in firefox
            const device = await adapter?.requestDevice();
            if (!adapter || !device) {
                throw new Error("no webgpu device");
            }
            if (adapter?.info?.isFallbackAdapter) {
                alert("fallback to cpu simulated device, bad performance likely.\ntry chrome://flags/#enable-vulkan");
            }
            return device;

        } catch (e) {
            console.error(e);
            alert("no webgpu support, try chrome.\ncompatible browsers: https://caniuse.com/webgpu");
            throw new Error("no webgpu support");
        }
    }

	private getContext(): [GPUCanvasContext, GPUTextureFormat] {
        const context = this.canvas.getContext("webgpu");
        if (!context) {
            throw new Error("no webgpu context");
        }

        const presentationFormat = navigator.gpu.getPreferredCanvasFormat();
        context.configure({
            device: this.device,
            format: presentationFormat,
            usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
        });
        return [context, presentationFormat];
    }

    // ---- load scene resources ---- 

    async loadScene(scene: Scene) {
        this.setResolution(scene.resolution, scene.portalCameras.length);
        await this.loadWorld(scene);
        await this.loadPost(scene.post);
    }

    setResolution(resolution: Vec2, n_portals: number) {
        this.canvas.width = resolution.x;
        this.canvas.height = resolution.y;

        this.resources.recreateFramebuffers(resolution, n_portals, this.context.getCurrentTexture());
    }

    private async loadWorld(scene: Scene) {
        // destroy and recreate world and object buffers
        this.resources.destroyWorldBuffers();
        this.resources.objectResources.clear();

        this.resources.globalUniformBuffer = this.resources.createGlobalUniformBuffer();

        for (let obj of scene.objects) {
            await this.loadObject(obj);
        }
    }

    private async loadObject(obj: Object) {
        if (this.resources.objectResources.has(obj.id)) {
            // already loaded, destroy old buffers
            this.resources.destroyObjectBuffers(obj.id);
        }
        obj.reload = false;
        obj.update = true; // always need to update uniform buffers after this

        // pipeline, turns out we have to make one per object due to layout auto bindgroup constraints
        const pipeline = this.resources.createObjectPipeline(obj.vert.shader, obj.frag.shader);

        // uniforms, uniform bindgroup
        const [baseUniformBuffer, vertUniformBuffer, fragUniformBuffer, uniformBindgroup] = this.resources.createObjectUniformBuffers(obj.vert.uniforms, obj.frag.uniforms, pipeline);

        // vertex asset buffer
        if (!this.resources.vertexBuffers.has(obj.mesh.path)) {
            const vertexBuffer = this.resources.createVertexBuffer(obj.mesh);
            this.resources.vertexBuffers.set(obj.mesh.path, vertexBuffer);
        }

        // texture asset buffers
        for (let texture of [obj.vert.textures, obj.frag.textures].flat()) {
            if (!texture.builtin) { // concrete data
                if (!this.resources.textureBuffers.has(texture.path)) {
                    const textureBuffer = this.resources.createTextureBuffer(texture);
                    this.resources.textureBuffers.set(texture.path, textureBuffer);
                }
            }
        }

        // texture bindgroups
        const vertTextureBuffers = obj.vert.textures.map(texture => this.resources.resolveTextureBuffer(texture));
        const vertTextureBindgroup = this.resources.createTextureBindgroup(vertTextureBuffers, pipeline, LAYOUT.world.vertTextures);

        const fragTextureBuffers = obj.frag.textures.map(texture => this.resources.resolveTextureBuffer(texture));
        const fragTextureBindgroup = this.resources.createTextureBindgroup(fragTextureBuffers, pipeline, LAYOUT.world.fragTextures);

        // store to object resources
        let objectResources: ObjectResources = {
            pipeline,
            baseUniformBuffer,
            vertUniformBuffer,
            fragUniformBuffer,
            uniformBindgroup,
            vertTextureBindgroup,
            fragTextureBindgroup,
        };
        this.resources.objectResources.set(obj.id, objectResources);
    }

    async loadPost(post: PostShaderStage) {
        this.resources.destroyPostBuffers();

        // post pipeline
        const pipeline = this.resources.createPostPipeline(post.shader, this.presentationFormat);

        // post uniforms
        const [baseUniformBuffer, postUniformBuffer, uniformBindgroup] = this.resources.createPostUniformBuffers(post.uniforms, pipeline);

        // framebuffer textures
        const framebufferBindgroup = this.resources.createPostFramebufferBindgroup(pipeline);

        // post textures
        for (let texture of post.textures) {
            if (!texture.builtin) { // concrete data
                if (!this.resources.textureBuffers.has(texture.path)) {
                    const textureBuffer = this.resources.createTextureBuffer(texture);
                    this.resources.textureBuffers.set(texture.path, textureBuffer);
                }
            }
        }
        const textureBuffers = post.textures.map(texture => this.resources.resolveTextureBuffer(texture));
        const textureBindgroup = this.resources.createTextureBindgroup(textureBuffers, pipeline, LAYOUT.post.textures);

        // store to post resources
        this.resources.postResources = {
            pipeline,
            baseUniformBuffer,
            postUniformBuffer,
            uniformBindgroup,
            textureBindgroup,
            framebufferBindgroup,
        };
    }

    // ---- drawing ----

    async drawScene(scene: Scene, camera: Camera, time: number, frame: number) {
        // initialize new objects
        for (let obj of scene.objects) {
            if (!this.resources.objectResources.has(obj.id) || obj.vert.textures.find(t => t.builtin) || obj.frag.textures.find(t => t.builtin)) { // always recreate bindgroups if using builtins, in case framebuffers were resized
                obj.reload = true;
            }
        }
        for (let obj of scene.objects) {
            if (obj.reload) {
                await this.loadObject(obj);
            }
        }

        // update object buffers once for all render passes
        this.updateObjectBuffers(scene);

        // draw portals (including post pass)
        for (let [i, portalCamera] of scene.portalCameras.entries()) {
            // draw from portal camera pov
            this.updateGlobalBuffers(scene, portalCamera, time, frame);
            this.drawObjects(scene, `portal_${i}`);
            this.updatePostBuffers(scene, portalCamera, time, frame);
            this.drawPost();

            // copy color buffer to portal framebuffer texture
            const encoder = this.device.createCommandEncoder({ label: `copy portal ${i}` });
            encoder.copyTextureToTexture({texture: this.context.getCurrentTexture()}, {texture: this.resources.framebuffers.portals[i]}, [this.context.getCurrentTexture().width, this.context.getCurrentTexture().height])
            this.device.queue.submit([encoder.finish()]);
        }

        if (scene.shadowCamera) {
            // draw from shadow source pov
            this.updateGlobalBuffers(scene, scene.shadowCamera, time, frame);
            this.drawObjects(scene, "shadow");

            // copy depth buffer to shadow map texture
            const encoder = this.device.createCommandEncoder({ label: "copy depth" });
            encoder.copyTextureToTexture({texture: this.resources.framebuffers.depth}, {texture: this.resources.framebuffers.shadowmap}, [this.resources.framebuffers.depth.width, this.resources.framebuffers.depth.height])
            this.device.queue.submit([encoder.finish()]);
        }

        this.updateGlobalBuffers(scene, camera, time, frame);
        this.drawObjects(scene, "world");
        this.updatePostBuffers(scene, camera, time, frame);
        this.drawPost();

        if (scene.objects.flatMap(obj => obj.frag.textures.map(t => t.path)).includes("$framebuffer")) { // only copy if we intend to use it
            // copy color buffer to final framebuffer texture
            const encoder = this.device.createCommandEncoder({ label: "copy framebuffer" });
            encoder.copyTextureToTexture({texture: this.context.getCurrentTexture()}, {texture: this.resources.framebuffers.final}, [this.context.getCurrentTexture().width, this.context.getCurrentTexture().height])
            this.device.queue.submit([encoder.finish()]);
        }
    }

    private updateGlobalBuffers(scene: Scene, camera: Camera, time: number, frame: number) {
        this.profiler.start("    bufferGlobal");

        // global uniforms, always update
        let globalUniforms = new GlobalUniforms();
        globalUniforms.time = time;
        globalUniforms.frame = frame;
        globalUniforms.fov = camera.fov;
        globalUniforms.resolution = new Vec2(this.canvas.width, this.canvas.height);
        globalUniforms.view_pos = camera.model.translation();
        globalUniforms.view = camera.view;
        globalUniforms.projection = camera.projection;
        globalUniforms.shadow_view = scene.shadowCamera?.view ?? new Mat4();
        globalUniforms.shadow_projection = scene.shadowCamera?.projection ?? new Mat4();

        const globalUniformBuffer = this.resources.globalUniformBuffer;
        if (!globalUniformBuffer) {
            throw new Error(`missing global uniform buffer`);
        }
        this.device.queue.writeBuffer(globalUniformBuffer, 0, globalUniforms.update().buffer);
        
        this.profiler.stop("    bufferGlobal");
    }

    private updateObjectBuffers(scene: Scene) {
        this.profiler.start("    bufferObjects");

        for (let obj of scene.objects) {
            if (!obj.update) {
                continue;
            }
            obj.update = false;
            
            let objectUniforms = new ObjectUniforms();
            objectUniforms.mask = obj.mask;
            objectUniforms.cull = obj.cull;
            objectUniforms.id = obj.id;
            objectUniforms.uv_scale = obj.uv_scale;
            objectUniforms.color = obj.color;
            objectUniforms.vert_config = obj.vert.config;
            objectUniforms.frag_config = obj.frag.config;
            const model = obj.computeWorldModel();
            objectUniforms.model = model;
            objectUniforms.normal = model.inverse().transpose();

            const baseUniformBuffer = this.resources.objectResources.get(obj.id)?.baseUniformBuffer;
            const vertUniformBuffer = this.resources.objectResources.get(obj.id)?.vertUniformBuffer;
            const fragUniformBuffer = this.resources.objectResources.get(obj.id)?.fragUniformBuffer;
            if (!baseUniformBuffer || !vertUniformBuffer || !fragUniformBuffer) {
                throw new Error(`missing uniform buffers ${obj.id}`);
            }

            this.device.queue.writeBuffer(baseUniformBuffer, 0, objectUniforms.update().buffer);
            if (obj.vert.uniforms.size() > 0) {
                this.device.queue.writeBuffer(vertUniformBuffer, 0, obj.vert.uniforms.update().buffer);
            }
            if (obj.frag.uniforms.size() > 0) {
                this.device.queue.writeBuffer(fragUniformBuffer, 0, obj.frag.uniforms.update().buffer);
            }
        }

        this.profiler.stop("    bufferObjects");
    }

    private updatePostBuffers(scene: Scene, camera: Camera, time: number, frame: number) {
        this.profiler.start("    bufferPost");

        let baseUniforms = new PostBaseUniforms();
        baseUniforms.time = time;
        baseUniforms.frame = frame;
        baseUniforms.resolution = new Vec2(this.canvas.width, this.canvas.height);
        baseUniforms.post_config = scene.post.config;
        baseUniforms.view = camera.view;
        baseUniforms.projection = camera.projection;


        const baseUniformBuffer = this.resources.postResources?.baseUniformBuffer;
        const fragUniformBuffer = this.resources.postResources?.postUniformBuffer;
        if (!baseUniformBuffer || !fragUniformBuffer) {
            throw new Error(`missing post uniform buffers`);
        }

        this.device.queue.writeBuffer(baseUniformBuffer, 0, baseUniforms.update().buffer);

        let postUniforms = scene.post.uniforms;
        if (postUniforms.size() > 0) {
            this.device.queue.writeBuffer(fragUniformBuffer, 0, postUniforms.update().buffer);
        }

        this.profiler.stop("    bufferPost");
    }

    private drawObjects(scene: Scene, drawMode: "world" | "shadow" | `portal_${number}`) {
        this.profiler.start("    drawObjects");

        const encoder = this.device.createCommandEncoder({ label: "world render encoder" });
        const pass = encoder.beginRenderPass(this.resources.worldRenderPassDescriptor);
        for (let obj of scene.objects) {
            // decide wether to draw object based on what were using the draw call for
            if (drawMode == "world") {
                if (!obj.visible) {
                    continue;
                }
            } else if (drawMode == "shadow") {
                if (!obj.shadows) {
                    continue;
                }
            } else if (drawMode.startsWith("portal")) {
                let i = parseFloat(drawMode.split("_")[1]);
                if (obj.portal_visible && !obj.portal_visible[i]) {
                    continue;
                }
            }

            const pipeline = this.resources.objectResources.get(obj.id)?.pipeline;
            const vertexBuffer = this.resources.vertexBuffers.get(obj.mesh.path);
            const uniformBindgroup = this.resources.objectResources.get(obj.id)?.uniformBindgroup;
            const vertTextureBindgroup = this.resources.objectResources.get(obj.id)?.vertTextureBindgroup;
            const fragTextureBindgroup = this.resources.objectResources.get(obj.id)?.fragTextureBindgroup;
            if (!pipeline || !vertexBuffer || !uniformBindgroup || !vertTextureBindgroup || !fragTextureBindgroup) {
                throw new Error(`missing object bindgroups ${obj.id}, ${obj.tags}, ${obj.mesh}, ${obj.vert.textures}, ${obj.frag.textures}`);
            }

            pass.setPipeline(pipeline);
            pass.setVertexBuffer(LAYOUT.world.vertexBuffer.slot, vertexBuffer);
            pass.setBindGroup(LAYOUT.world.uniforms.group, uniformBindgroup);
            pass.setBindGroup(LAYOUT.world.vertTextures.group, vertTextureBindgroup);
            pass.setBindGroup(LAYOUT.world.fragTextures.group, fragTextureBindgroup);
            pass.draw(vertexBuffer.size / 4 / MESH_STRIDE, obj.vert.uniforms.instanceCount || 1);
        }
        pass.end();
        this.device.queue.submit([encoder.finish()]);

        this.profiler.stop("    drawObjects");
    }

    private drawPost() {
        this.profiler.start("    drawPost");

        (this.resources.postRenderPassDescriptor.colorAttachments as GPURenderPassColorAttachment[])[0].view = this.context.getCurrentTexture().createView();
        const postEncoder = this.device.createCommandEncoder({ label: "post render encoder" });
        const postPass = postEncoder.beginRenderPass(this.resources.postRenderPassDescriptor);

        const pipeline = this.resources.postResources?.pipeline;
        const uniformBindgroup = this.resources.postResources?.uniformBindgroup;
        const textureBindgroup = this.resources.postResources?.textureBindgroup;
        const framebufferBindgroup = this.resources.postResources?.framebufferBindgroup;
        if (!pipeline || !uniformBindgroup || !textureBindgroup || !framebufferBindgroup) {
            throw new Error(`missing post bindgroups`);
        }
        
        postPass.setPipeline(pipeline);
        postPass.setBindGroup(LAYOUT.post.uniforms.group, uniformBindgroup);
        postPass.setBindGroup(LAYOUT.post.textures.group, textureBindgroup);
        postPass.setBindGroup(LAYOUT.post.framebuffers.group, framebufferBindgroup);
        postPass.draw(6); // screenquad
        postPass.end();
        this.device.queue.submit([postEncoder.finish()]);

        this.profiler.stop("    drawPost");
    }
}