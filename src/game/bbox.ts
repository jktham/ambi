import { Mat4, Vec3 } from "../lib/vec";

/** axis aligned bounding box */
export class Bbox {
	min: Vec3 = new Vec3(Infinity, Infinity, Infinity);
	max: Vec3 = new Vec3(-Infinity, -Infinity, -Infinity);

	/** defaults to [inf, -inf] (never intersects) */
	constructor(bounds?: [Vec3, Vec3]) {
		if (bounds) {
			if (bounds.length != 2) {
				throw new Error("invalid bbox initializer length");
			}
			this.min = new Vec3(Math.min(bounds[0].x, bounds[1].x), Math.min(bounds[0].y, bounds[1].y), Math.min(bounds[0].z, bounds[1].z));
			this.max = new Vec3(Math.max(bounds[0].x, bounds[1].x), Math.max(bounds[0].y, bounds[1].y), Math.max(bounds[0].z, bounds[1].z));
		}
	}

	/** returns new bbox with increased margins */
	widen(margin: number): Bbox {
		return new Bbox([this.min.sub(margin), this.max.add(margin)]);
	}

	/** check if point inside transformed bbox */
	intersectsPoint(model: Mat4, pos: Vec3): boolean {
		pos = model.inverse().mulVec(pos);
		return (
			pos.x >= this.min.x && pos.x <= this.max.x &&
			pos.y >= this.min.y && pos.y <= this.max.y &&
			pos.z >= this.min.z && pos.z <= this.max.z
		);
	}

	/** check if 2 transformed bboxes intersect, widens other_bbox to new axis alignment after transform */
	intersectsBbox(model: Mat4, other_bbox: Bbox, other_model: Mat4): boolean {
		let tf = model.inverse().mul(other_model);

		let corners: Vec3[] = [
			new Vec3(other_bbox.min.x, other_bbox.min.y, other_bbox.min.z),
			new Vec3(other_bbox.min.x, other_bbox.min.y, other_bbox.max.z),
			new Vec3(other_bbox.min.x, other_bbox.max.y, other_bbox.min.z),
			new Vec3(other_bbox.min.x, other_bbox.max.y, other_bbox.max.z),
			new Vec3(other_bbox.max.x, other_bbox.min.y, other_bbox.min.z),
			new Vec3(other_bbox.max.x, other_bbox.min.y, other_bbox.max.z),
			new Vec3(other_bbox.max.x, other_bbox.max.y, other_bbox.min.z),
			new Vec3(other_bbox.max.x, other_bbox.max.y, other_bbox.max.z),
		];
		corners = corners.map(v => tf.mulVec(v));

		let min = new Vec3(Infinity, Infinity, Infinity);
		let max = new Vec3(-Infinity, -Infinity, -Infinity);
		for (let v of corners) {
			min.x = Math.min(min.x, v.x);
			min.y = Math.min(min.y, v.y);
			min.z = Math.min(min.z, v.z);
			max.x = Math.max(max.x, v.x);
			max.y = Math.max(max.y, v.y);
			max.z = Math.max(max.z, v.z);
		}

		return (
			max.x >= this.min.x && min.x <= this.max.x &&
			max.y >= this.min.y && min.y <= this.max.y &&
			max.z >= this.min.z && min.z <= this.max.z
		);
	}
	
}
