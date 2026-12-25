struct VertexIn {
	@location(0) pos: vec3f, // object space
	@location(1) normal: vec3f,
	@location(2) color: vec4f,
	@location(3) uv: vec2f,
	@location(4) tangent: vec3f, // GL tangent
};

struct VertexOut {
	@builtin(position) ndc: vec4f, // -1..1
	@location(0) pos: vec3f, // world space
	@location(1) normal: vec3f,
	@location(2) color: vec4f,
	@location(3) uv: vec2f,
	@location(4) tangent: vec3f, // GL tangent
	@location(5) w: f32, // clip space w, for perspective-incorrect interpolation
	@location(6) bary: vec3f, // barycentric triangle coords, 0..1
	@location(7) shadow_space: vec4f, // -1..1
};

struct FragmentIn {
	@builtin(position) screen: vec4f, // 0..res
	@location(0) pos: vec3f, // world space
	@location(1) normal: vec3f,
	@location(2) color: vec4f,
	@location(3) uv: vec2f,
	@location(4) tangent: vec3f, // GL tangent
	@location(5) w: f32, // clip space w, for perspective-incorrect interpolation
	@location(6) bary: vec3f, // barycentric triangle coords, 0..1
	@location(7) shadow_space: vec4f, // -1..1
};

struct FragmentOut {
	@location(0) color: vec4f,
	@location(1) pos_depth: vec4f,
	@location(2) normal_mask: vec4f,
};

/// world frag shader output
struct FbData {
	color: vec4f,
	pos: vec3f,
	depth: f32,
	normal: vec3f,
	mask: u32,
};

/// global world pass uniforms
struct GlobalUniforms {
	time: f32,
	frame: f32,
	fov: f32,
	resolution: vec2f,
	view_pos: vec3f,
	view: mat4x4f,
	view_inv: mat4x4f,
	projection: mat4x4f,
	shadow_transform: mat4x4f,
};

/// per object world pass uniforms
struct ObjectUniforms {
	mask: f32,
	cull: f32,
	id: f32,
	uv_scale: vec2f,
	color: vec4f,
	vert_config: vec4f,
	frag_config: vec4f,
	model: mat4x4f,
	normal: mat4x4f,
};

/// base post pass uniforms
struct PostBaseUniforms {
	time: f32,
	frame: f32,
	resolution: vec2f,
	post_config: vec4f,
	view: mat4x4f,
	projection: mat4x4f,
};

/// encode world pass output data into framebuffers
fn encodeFbData(data: FbData) -> FragmentOut {
	var out: FragmentOut;
	out.color = data.color;
	out.pos_depth = vec4f(data.pos, data.depth);
	out.normal_mask = vec4f((data.normal + 1.0) / 2.0, f32(data.mask) / 255.0);
	return out;
}

/// decode post pass input framebuffers back into data
fn decodeFbData(pixel: vec2i, fb_color: texture_storage_2d<rgba8unorm, read>, fb_pos_depth: texture_storage_2d<rgba32float, read>, fb_normal_mask: texture_storage_2d<rgba8unorm, read>) -> FbData {
	var data: FbData;
	let color = textureLoad(fb_color, pixel);
	let pd = textureLoad(fb_pos_depth, pixel);
	let nm = textureLoad(fb_normal_mask, pixel);

	data.color = color;
	data.pos = pd.xyz;
	data.depth = pd.w;
	data.normal = nm.xyz * 2.0 - 1.0;
	data.mask = u32(nm.w * 255.0);

	return data;
}

fn decideDiscard(color: vec4f, pos: vec3f, normal: vec3f, view_pos: vec3f, cull: f32) {
	if (color.a == 0.0) {
		discard;
	}

	if (cull != 0.0) {
		let view_dir = normalize(view_pos - pos);
		let face = dot(normalize(normal), view_dir);
		if (face * cull < 0.0) {
			discard;
		}
	}
}
