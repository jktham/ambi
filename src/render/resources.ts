import { type Mesh, type MeshPath, type TexturePath, type Texture, type VertShaderPath, type Shader } from "../assets/assets";
import { defaultQuadShader } from "../assets/constants";
import { MESH_STRIDE } from "../assets/constants";
import type { oid } from "../game/object";
import { GlobalUniforms, ObjectUniforms, PostBaseUniforms, Uniforms } from "./uniforms";
import type { Vec2 } from "../lib/vec";
import type { ToPrimitive } from "../lib/typing";

/** layout of bindgroups */
export const LAYOUT = {
    world: {
        vertexBuffer: {
            slot: 0
        },
        uniforms: {
            group: 0,
            globalUniforms: {
                binding: 0
            },
            objectUniforms: {
                binding: 1
            },
            vertUniforms: {
                binding: 2
            },
            fragUniforms: {
                binding: 3
            },
        },
        vertTextures: {
            group: 1,
            sampler: {
                binding: 0
            },
            samplerDirect: {
                binding: 1
            },
            textureArray: {
                binding: 2
            }
        },
        fragTextures: {
            group: 2,
            sampler: {
                binding: 0
            },
            samplerDirect: {
                binding: 1
            },
            textureArray: {
                binding: 2
            }
        },
    },
    post: {
        uniforms: {
            group: 0,
            baseUniforms: {
                binding: 0
            },
            postUniforms: {
                binding: 1
            }
        },
        textures: {
            group: 1,
            sampler: {
                binding: 0
            },
            samplerDirect: {
                binding: 1
            },
            textureArray: {
                binding: 2
            }
        },
        framebuffers: {
            group: 2,
            color: {
                binding: 0
            },
            posDepth: {
                binding: 1
            },
            normalMask: {
                binding: 2
            }
        }
    }
} as const;

export type Framebuffers = {
    // world render targets
    depth: GPUTexture;
    color: GPUTexture;
    posDepth: GPUTexture;
    normalMask: GPUTexture;

    // builtins
    shadowmap: GPUTexture;
    final: GPUTexture;
    portals: GPUTexture[];
};

export type ObjectResources = {
    pipeline: GPURenderPipeline;
    baseUniformBuffer: GPUBuffer;
    vertUniformBuffer: GPUBuffer;
    fragUniformBuffer: GPUBuffer;
    uniformBindgroup: GPUBindGroup;
    vertTextureBindgroup: GPUBindGroup;
    fragTextureBindgroup: GPUBindGroup;
};

export type PostResources = {
    pipeline: GPURenderPipeline;
    baseUniformBuffer: GPUBuffer;
    postUniformBuffer: GPUBuffer;
    uniformBindgroup: GPUBindGroup;
    textureBindgroup: GPUBindGroup;
    framebufferBindgroup: GPUBindGroup;
};

/** renderer resources, handles low level buffers */
export class Resources {
    private device: GPUDevice;

    // resolution dependent textures
    framebuffers: Framebuffers;

    // render pass descriptors
    worldRenderPassDescriptor: GPURenderPassDescriptor;
    postRenderPassDescriptor: GPURenderPassDescriptor;

    // asset buffers
    vertexBuffers: Map<MeshPath, GPUBuffer> = new Map(); // shared mesh assets
    textureBuffers: Map<TexturePath, GPUTexture> = new Map(); // shared texture assets

    // world resources
    globalUniformBuffer?: GPUBuffer;
    objectResources: Map<oid, ObjectResources> = new Map();

    // post resources
    postResources?: PostResources;

    constructor(device: GPUDevice, resolution: Vec2, n_portals: number, renderTarget: GPUTexture) {
		this.device = device;
        this.framebuffers = this.createFramebufferTextures(resolution, n_portals);
        [this.worldRenderPassDescriptor, this.postRenderPassDescriptor] = this.createRenderPasses(renderTarget);
    }

    recreateFramebuffers(resolution: Vec2, n_portals: number, renderTarget: GPUTexture) {
        this.destroyFramebufferTextures();
        this.framebuffers = this.createFramebufferTextures(resolution, n_portals);
        [this.worldRenderPassDescriptor, this.postRenderPassDescriptor] = this.createRenderPasses(renderTarget);
    }

    // ---- config render targets ----

    createFramebufferTextures(resolution: Vec2, n_portals: number): Framebuffers {
        let framebuffers: Framebuffers = {
            depth: this.device.createTexture({
                label: "depth texture",
                size: [resolution.x, resolution.y],
                format: 'depth32float',
                usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC
            }),
            color: this.device.createTexture({
                label: "color framebuffer",
                size: [resolution.x, resolution.y],
                format: "rgba8unorm",
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC,
            }),
            posDepth: this.device.createTexture({
                label: "pos/depth framebuffer",
                size: [resolution.x, resolution.y],
                format: "rgba32float",
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
            }),
            normalMask: this.device.createTexture({
                label: "normal/mask framebuffer",
                size: [resolution.x, resolution.y],
                format: "rgba8unorm",
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.STORAGE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT,
            }),
            shadowmap: this.device.createTexture({
                label: "shadowmap",
                size: [resolution.x, resolution.y],
                format: 'depth32float',
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST
            }),
            final: this.device.createTexture({
                label: "prev framebuffer",
                size: [resolution.x, resolution.y],
                format: "rgba8unorm",
                usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
            }),
            portals: new Array(n_portals).fill(0).map((_, i) => {
                return this.device.createTexture({
                    label: `portal ${i} framebuffer`,
                    size: [resolution.x, resolution.y],
                    format: "rgba8unorm",
                    usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
                });
            })
        };
        return framebuffers;
    }

    destroyFramebufferTextures() {
        this.framebuffers.depth.destroy();
        this.framebuffers.color.destroy();
        this.framebuffers.posDepth.destroy();
        this.framebuffers.normalMask.destroy();

        this.framebuffers.shadowmap.destroy();
        this.framebuffers.final.destroy();
        this.framebuffers.portals.map(t => t.destroy());
    }

    createRenderPasses(renderTarget: GPUTexture): [GPURenderPassDescriptor, GPURenderPassDescriptor] {
        let worldRenderPassDescriptor: GPURenderPassDescriptor = {
            label: "render pass descriptor",
            colorAttachments: [{
                clearValue: [0.0, 0.0, 0.0, 0.0],
                loadOp: "clear",
                storeOp: "store",
                view: this.framebuffers.color.createView()
            }, {
                clearValue: [0.0, 0.0, 0.0, 0.0],
                loadOp: "clear",
                storeOp: "store",
                view: this.framebuffers.posDepth.createView()
            }, {
                clearValue: [0.5, 0.5, 0.5, 0.0],
                loadOp: "clear",
                storeOp: "store",
                view: this.framebuffers.normalMask.createView()
            }],
            depthStencilAttachment: {
                depthClearValue: 0,
                depthLoadOp: 'clear',
                depthStoreOp: 'store',
                view: this.framebuffers.depth.createView(),
            }
        };

        let postRenderPassDescriptor: GPURenderPassDescriptor = {
            label: "post render pass descriptor",
            colorAttachments: [{
                clearValue: [0.0, 0.0, 0.0, 0.0],
                loadOp: "clear",
                storeOp: "store",
                view: renderTarget.createView()
            }]
        };

        return [worldRenderPassDescriptor, postRenderPassDescriptor];
    }

    // ---- create and destroy asset-dependent resources ---- 

    createGlobalUniformBuffer(): GPUBuffer {
        const globalUniformLength = new GlobalUniforms().size();
        const globalUniformBuffer = this.device.createBuffer({
            label: "global uniform buffer",
            size: globalUniformLength * 4,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        return globalUniformBuffer;
    }

    createObjectPipeline(name: string, vertShader: Shader, fragShader: Shader): GPURenderPipeline {
        if (vertShader.stage != "vert") {
            throw new Error(`shader ${vertShader.path} is not a vert shader`);
        }
        if (fragShader.stage != "frag") {
            throw new Error(`shader ${fragShader.path} is not a frag shader`);
        }

        const vertexShader = this.device.createShaderModule({
            label: `vertex shader: ${vertShader}`,
            code: vertShader.code,
        });
        const fragmentShader = this.device.createShaderModule({
            label: `fragment shader: ${fragShader}`,
            code: fragShader.code,
        });

        const pipeline = this.device.createRenderPipeline({
            label: `world render pipeline: ${name}, ${vertShader}/${fragShader}`,
            layout: "auto",
            vertex: {
                module: vertexShader,
                buffers: [
                    {
                        arrayStride: MESH_STRIDE * 4,
                        attributes: [
                            {shaderLocation: 0, offset: 0, format: "float32x3"}, // pos
                            {shaderLocation: 1, offset: 3 * 4, format: "float32x3"}, // normal
                            {shaderLocation: 2, offset: 6 * 4, format: "float32x4"}, // color
                            {shaderLocation: 3, offset: 10 * 4, format: "float32x2"}, // uv
                            {shaderLocation: 4, offset: 12 * 4, format: "float32x3"}, // tangent
                        ]
                    }
                ]
            },
            fragment: {
                module: fragmentShader,
                targets: [
                    { // color
                        format: "rgba8unorm",
                        blend: {
                            color: {
                                srcFactor: 'one',
                                dstFactor: 'one-minus-src-alpha'
                            },
                            alpha: {
                                srcFactor: 'one',
                                dstFactor: 'one-minus-src-alpha'
                            },
                        },
                    },
                    {  // posDepth
                        format: "rgba32float",
                    },
                    { // normalMask
                        format: "rgba8unorm",
                    },
                ]
            },
            depthStencil: {
                depthWriteEnabled: true,
                depthCompare: 'greater' as GPUCompareFunction,
                format: 'depth32float' as GPUTextureFormat,
            },
            primitive: {
                topology: "triangle-list",
                frontFace: "ccw",
                cullMode: "none"
            }
        });
        return pipeline;
    }

    /** create object uniforms and bindgroup at group 0 */
    createObjectUniformBuffers(name: string, vertUniforms: Uniforms, fragUniforms: Uniforms, pipeline: GPURenderPipeline): [GPUBuffer, GPUBuffer, GPUBuffer, GPUBindGroup] {
        const globalUniformBuffer = this.globalUniformBuffer;
        if (!globalUniformBuffer) {
            throw new Error(`missing global uniform buffer`);
        }

        const objectUniformLength = new ObjectUniforms().size();
        const objectUniformBuffer = this.device.createBuffer({
            label: `object base uniform buffer: ${name}, ${vertUniforms.name}/${fragUniforms.name}`,
            size: objectUniformLength * 4,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });

        const vertUniformLength = vertUniforms.size();
        const vertUniformBuffer = this.device.createBuffer({
            label: `vert uniform buffer: ${name}, ${vertUniforms.name}`,
            size: vertUniformLength * 4,
            usage: ((vertUniforms.useStorageBuffer === true) ? GPUBufferUsage.STORAGE : GPUBufferUsage.UNIFORM) | GPUBufferUsage.COPY_DST,
        });
        if (vertUniformLength > 0) {
            this.device.queue.writeBuffer(vertUniformBuffer, 0, vertUniforms.update().buffer);
        }

        const fragUniformLength = fragUniforms.size();
        const fragUniformBuffer = this.device.createBuffer({
            label: `frag uniform buffer: ${name}, ${fragUniforms.name}`,
            size: fragUniformLength * 4,
            usage: ((fragUniforms.useStorageBuffer === true) ? GPUBufferUsage.STORAGE : GPUBufferUsage.UNIFORM) | GPUBufferUsage.COPY_DST,
        });
        if (fragUniformLength > 0) {
            this.device.queue.writeBuffer(fragUniformBuffer, 0, fragUniforms.update().buffer);
        }

        let uniformBindings: GPUBindGroupEntry[] = [];
        uniformBindings.push({ binding: LAYOUT.world.uniforms.globalUniforms.binding, resource: { buffer: globalUniformBuffer }});
        uniformBindings.push({ binding: LAYOUT.world.uniforms.objectUniforms.binding, resource: { buffer: objectUniformBuffer }});
        if (vertUniformLength > 0) {
            uniformBindings.push({ binding: LAYOUT.world.uniforms.vertUniforms.binding, resource: { buffer: vertUniformBuffer }});
        }
        if (fragUniformLength > 0) {
            uniformBindings.push({ binding: LAYOUT.world.uniforms.fragUniforms.binding, resource: { buffer: fragUniformBuffer }});
        }

        const uniformBindgroup = this.device.createBindGroup({
            label: `uniform bindgroup: ${name}, ${vertUniforms.name}/${fragUniforms.name}`,
            layout: pipeline.getBindGroupLayout(LAYOUT.world.uniforms.group),
            entries: uniformBindings,
        });

        return [objectUniformBuffer, vertUniformBuffer, fragUniformBuffer, uniformBindgroup];
    }

    /** create vertex buffer from mesh asset and write */
    createVertexBuffer(mesh: Mesh): GPUBuffer {
        const vertexBuffer = this.device.createBuffer({
            label: `vertex buffer: ${mesh.path}`,
            size: mesh.data.byteLength,
            usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST,
        });
        this.device.queue.writeBuffer(vertexBuffer, 0, mesh.data.buffer);
        return vertexBuffer;
    }

    /** resolve a texture to its corresponding GPUTexture */
    resolveTextureBuffer(texture: Texture): GPUTexture {
        if (texture.builtin) {
            if (texture.path == "$shadowmap") {
                return this.framebuffers.shadowmap;
            } else if (texture.path == "$framebuffer") {
                return this.framebuffers.final;
            } else if (texture.path.startsWith("$portal")) {
                let i = parseFloat(texture.path.split("_")[1]);
                if (isNaN(i) || i < 0 || i >= this.framebuffers.portals.length) {
                    throw new Error(`invalid portal texture label ${texture.path}`);
                }
                return this.framebuffers.portals[i];
            } else {
                throw new Error(`unknown builtin texture label ${texture}`);
            }
        } else {
            if (!this.textureBuffers.has(texture.path)) {
                throw new Error(`texture buffer ${texture.path} not available`);
            }
            return this.textureBuffers.get(texture.path)!;
        }
    }

    /** create texture buffer from texture asset and write */
    createTextureBuffer(texture: Texture): GPUTexture {
        const textureBuffer = this.device.createTexture({
            label: `texture buffer: ${texture.path}`,
            size: [texture.width, texture.height],
            format: "rgba8unorm",
            usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST,
        });
        this.device.queue.writeTexture(
            {texture: textureBuffer},
            texture.data,
            {bytesPerRow: 4 * texture.width},
            {width: texture.width, height: texture.height}
        );
        return textureBuffer;
    }

    /** create texture bindgroup at group from set of texture buffers */
    createTextureBindgroup(textures: GPUTexture[], pipeline: GPURenderPipeline, textureLayout: ToPrimitive<typeof LAYOUT.world.vertTextures>): GPUBindGroup {
        const sampler = this.device.createSampler({
            addressModeU: "repeat", 
            addressModeV: "repeat",
            magFilter: "nearest", // for crisp low res textures
            minFilter: "linear", // for less aliasing
            mipmapFilter: "linear",
        });
        const sampler_direct = this.device.createSampler({ // non-filtering sampler
            addressModeU: "clamp-to-edge", 
            addressModeV: "clamp-to-edge",
            magFilter: "nearest",
            minFilter: "nearest",
            mipmapFilter: "nearest",
        });
        let textureEntries = textures.map((t, i) => { return { binding: i + textureLayout.textureArray.binding, resource: t.createView() }});
        const textureBindgroup = this.device.createBindGroup({
            label: `texture bindgroup: ${textures.map(b => b.label).join("/")}`,
            layout: pipeline.getBindGroupLayout(textureLayout.group),
            entries: [
                { binding: textureLayout.sampler.binding, resource: sampler },
                { binding: textureLayout.samplerDirect.binding, resource: sampler_direct },
                ...textureEntries,
            ],
        });
        return textureBindgroup;
    }

    destroyWorldBuffers() {
        this.vertexBuffers.forEach(b => b.destroy());
        this.textureBuffers.forEach(b => b.destroy());
        this.objectResources.forEach((_, id) => this.destroyObjectBuffers(id));

        this.vertexBuffers = new Map();
        this.textureBuffers = new Map();
        this.globalUniformBuffer = undefined;
    }

    destroyObjectBuffers(id: oid) {
        let o = this.objectResources.get(id);
        o?.baseUniformBuffer.destroy();
        o?.vertUniformBuffer.destroy();
        o?.fragUniformBuffer.destroy();

        this.objectResources.delete(id);
    }

    // ---- post resources ----

    createPostPipeline(postShader: Shader, presentationFormat: GPUTextureFormat): GPURenderPipeline {
        if (postShader.stage != "post") {
            throw new Error(`shader ${postShader.path} is not a post shader`);
        }

        let vertShader: VertShaderPath = "shaders/post/quad.vert.wgsl";
        const vertexShader = this.device.createShaderModule({
            label: `post vertex shader: ${vertShader}`,
            code: defaultQuadShader.code,
        });
        const fragmentShader = this.device.createShaderModule({
            label: `post fragment shader: ${postShader.path}`,
            code: postShader.code,
        });

        const pipeline = this.device.createRenderPipeline({
            label: `post pipeline: ${vertShader}/${postShader}`,
            layout: "auto",
            vertex: {
                module: vertexShader,
            },
            fragment: {
                module: fragmentShader,
                targets: [
                    { format: presentationFormat }
                ]
            },
            primitive: {
                topology: "triangle-list",
                frontFace: "ccw",
                cullMode: "back"
            }
        });
        return pipeline;
    }

    /** create base and post uniforms and bindgroup at group 0 */
    createPostUniformBuffers(postUniforms: Uniforms, pipeline: GPURenderPipeline): [GPUBuffer, GPUBuffer, GPUBindGroup] {
        const baseUniformLength = new PostBaseUniforms().size();
        const baseUniformBuffer = this.device.createBuffer({
            label: `post base uniform buffer`,
            size: baseUniformLength * 4,
            usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
        });
        
        const postUniformLength = postUniforms.size();
        const postUniformBuffer = this.device.createBuffer({
            label: `post uniform buffer`,
            size: postUniformLength * 4,
            usage: ((postUniforms.useStorageBuffer === true) ? GPUBufferUsage.STORAGE : GPUBufferUsage.UNIFORM) | GPUBufferUsage.COPY_DST,
        });
        if (postUniformLength > 0) {
            this.device.queue.writeBuffer(postUniformBuffer, 0, postUniforms.update().buffer);
        }

        let uniformBindings: GPUBindGroupEntry[] = [];
        uniformBindings.push({ binding: LAYOUT.post.uniforms.baseUniforms.binding, resource: { buffer: baseUniformBuffer }});
        if (postUniformLength > 0) {
            uniformBindings.push({ binding: LAYOUT.post.uniforms.postUniforms.binding, resource: { buffer: postUniformBuffer }});
        }

        const uniformBindgroup = this.device.createBindGroup({
            label: `post uniform bindgroup`,
            layout: pipeline.getBindGroupLayout(LAYOUT.post.uniforms.group),
            entries: uniformBindings,
        });

        return [baseUniformBuffer, postUniformBuffer, uniformBindgroup];
    }

    /** create post fb bindgroup at group 2 */
    createPostFramebufferBindgroup(pipeline: GPURenderPipeline): GPUBindGroup {
        const framebufferBindgroup = this.device.createBindGroup({
            label: `post framebuffer bindgroup`,
            layout: pipeline.getBindGroupLayout(LAYOUT.post.framebuffers.group),
            entries: [
                { binding: LAYOUT.post.framebuffers.color.binding, resource: this.framebuffers.color.createView() },
                { binding: LAYOUT.post.framebuffers.posDepth.binding, resource: this.framebuffers.posDepth.createView() },
                { binding: LAYOUT.post.framebuffers.normalMask.binding, resource: this.framebuffers.normalMask.createView() },
            ],
        });
        return framebufferBindgroup;
    }

    destroyPostBuffers() {
        // todo: destroy post texture buffers separately from world texture buffers
        this.postResources?.baseUniformBuffer.destroy();
        this.postResources?.postUniformBuffer.destroy();

        this.postResources = undefined;
    }

	/** returns size of loaded buffers in megabytes */
	computeMemoryUsage(): number {
        const bytes_per_pixel = (format: GPUTextureFormat): number => {
            switch (format) {
                case "depth32float": return 4
                case "rgba8unorm": return 4;
                case "rgba32float": return 16;
                default: return 4;
            };
        };
        const texture_bytes = (texture: GPUTexture): number => {
            return texture.width * texture.height * bytes_per_pixel(texture.format);
        };
        
		let bytes = 0;
		for (let texture of [
            this.framebuffers.depth, 
            this.framebuffers.color, 
            this.framebuffers.posDepth, 
            this.framebuffers.normalMask, 
            this.framebuffers.shadowmap, 
            this.framebuffers.final,
            ...this.framebuffers.portals,
            ...this.textureBuffers.values(),
        ]) {
			bytes += texture_bytes(texture);
		}
		for (let buffer of [
            ...this.vertexBuffers.values(),
            this.globalUniformBuffer,
            ...[...this.objectResources.values()].map(o => o.baseUniformBuffer),
            ...[...this.objectResources.values()].map(o => o.vertUniformBuffer),
            ...[...this.objectResources.values()].map(o => o.fragUniformBuffer),
            this.postResources?.baseUniformBuffer,
            this.postResources?.postUniformBuffer,
        ]) {
			bytes += buffer?.size ?? 0;
		}
		return bytes / 1_000_000;
	}
}