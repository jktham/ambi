import { Camera } from "./camera";
import type { Object } from "./object";
import { clamp, deg } from "../lib/math";
import { Vec2, Vec3, Mat4 } from "../lib/vec";

type Collision = {
    position: Vec3,
    movement: Vec3,
    intersect: Vec3,
    dist: number,
    normal: Vec3,
};

export class Player {
	camera: Camera = new Camera();

	sensitivity: number = 1.0 / 400.0 * Math.PI;
	walkSpeed: number = 4.0;
	sprintMult: number = 4.0;
	jumpSpeed: number = 6.0;
	/** rate that velocity approaches target velocity */
	damping: number = 40.0;
	maxGroundAngle: number = 45.0;

	/** floor to eyes */
	height: number = 1.8;
	noclip: boolean = false;
	grounded: boolean = true;

	velocity: Vec3 = new Vec3();
	/** eyes */
	position: Vec3 = new Vec3();
	/** pitch, yaw, roll */
	rotation: Vec3 = new Vec3();
	front: Vec3 = new Vec3();
	right: Vec3 = new Vec3();
	/** relative to camera pitch */
	up: Vec3 = new Vec3();
	global_up: Vec3 = new Vec3(0, 1, 0);

	updateBasis() {
		let rot = Mat4.rotateHeading(this.rotation);
		this.front = rot.mulVec(new Vec3(0, 0, -1)).normalize();
		this.right = rot.mulVec(new Vec3(1, 0, 0)).normalize();
		this.up = rot.mulVec(new Vec3(0, 1, 0)).normalize();
	}

	/** update position based on key input, no gravity or collisions */
	moveFly(keys: Set<string>, deltaTime: number) {
		this.updateBasis();

		let dir = this.getInputDir(keys, false);
		const speed = keys.has("shift") ? this.walkSpeed * this.sprintMult : this.walkSpeed;

		this.velocity = dir.mul(speed);
		this.position = this.position.add(this.velocity.mul(deltaTime));
	}

	/** update position based on key input */
	moveWalk(keys: Set<string>, deltaTime: number, objects: Object[], gravity: number) {
		if (this.noclip) {
			return this.moveFly(keys, deltaTime);
		}
		this.updateBasis();

		this.grounded = this.checkGrounded(objects);
		if (this.grounded) { // clamp vertical speed
			this.velocity.y = Math.max(this.velocity.y, 0);
		}

		// approach target velocity
		let dir = this.getInputDir(keys, true);
		const speed = keys.has("shift") ? this.walkSpeed * this.sprintMult : this.walkSpeed;
		const target = dir.mul(speed);
		const diff = target.sub(this.velocity);
		const blend = 1 - Math.exp(-this.damping * deltaTime);
		this.velocity.x += diff.x * blend;
		this.velocity.z += diff.z * blend;

		if (this.grounded && keys.has(" ")) { // jump impulse
			this.velocity = this.velocity.add(this.global_up.mul(this.jumpSpeed));
			keys.delete(" ");
			this.grounded = false;
		}

		let movement = this.velocity.mul(deltaTime);
		if (!this.grounded) { // falling
			movement = movement.sub(this.global_up.mul(0.5 * gravity * deltaTime * deltaTime));
			this.velocity = this.velocity.sub(this.global_up.mul(gravity * deltaTime));
		}

		this.position = this.applyCollisions(this.position.sub(this.global_up.mul(this.height)), movement, 10, objects).add(this.global_up.mul(this.height));
	}

	/** update rotation based on cursor input */
	rotate(cursorChange: Vec2) {
		this.rotation.x += -cursorChange.y * this.sensitivity;
		this.rotation.y += -cursorChange.x * this.sensitivity;
		this.rotation.x = clamp(this.rotation.x, -Math.PI/2 + 0.01, Math.PI/2 - 0.01);

		this.updateBasis();
	}

	/** update player camera transforms, keep in sync with player pos */
	updateCamera() {
		this.camera.model = Mat4.translate(this.position).mul(Mat4.rotateHeading(this.rotation));
		this.camera.updateMatrices();
	}

	/** return normalized vector of movement key direction, optionally flatten to in-plane movement */
	getInputDir(actions: Set<string>, flatten: boolean): Vec3 {
		let front = this.front;
		let right = this.right;
		let up = this.up;

		if (flatten) { // in plane
			let normal = new Vec3(0, 1, 0);
			front = front.add(normal.mul(-front.dot(normal))).normalize();
			right = right.add(normal.mul(-right.dot(normal))).normalize();
			up = new Vec3();
		}

		let dir = new Vec3();
        for (let action of actions) {
			switch (action) {
				case "a":
					dir = dir.add(right.negate());
					break;
				case "d":
					dir = dir.add(right);
					break;
				case "r":
					dir = dir.add(up);
					break;
				case "f":
					dir = dir.add(up.negate());
					break;
				case "w":
					dir = dir.add(front);
					break;
				case "s":
					dir = dir.add(front.negate());
					break;
			}
		}

		return dir.normalize();
	}

	checkGrounded(objects: Object[]): boolean {
		let collisionsBelow = this.getCollisions(this.position.sub(this.global_up.mul(this.height)), this.global_up.mul(-0.1), objects);
		let collisionsGround = collisionsBelow.find(c => deg(Math.acos(c.normal.dot(this.global_up))) < this.maxGroundAngle)
		return collisionsGround != undefined;
	}

	/** apply collisions to desired player velocity and deflect accordingly */
	applyCollisions(position: Vec3, movement: Vec3, iterations: number, objects: Object[]): Vec3 {
		let collisions = this.getCollisions(position, movement, objects);
		collisions.sort((a, b) => a.dist - b.dist);

		for (let c of collisions) {
			if (movement.dot(c.normal) > 0) {
				c.normal = c.normal.mul(-1);
			}
			position = position.add(movement.normalize().mul(c.dist));
			position = position.add(c.normal.mul(0.01));
			let remainder = movement.normalize().mul(Math.max(0.0, movement.length()-c.dist));
			let reflected = remainder.sub(c.normal.mul(remainder.dot(c.normal)));

			if (reflected.length() > 0.0 && iterations > 0) {
				return this.applyCollisions(position, reflected, iterations-1, objects);
			}

			return position;
		}

		return position.add(movement);
	}

	/** get collisions at new desired position */
	getCollisions(position: Vec3, movement: Vec3, objects: Object[]): Collision[] {
		let collisions: Collision[] = [];

		for (let obj of objects) {
			if (obj.collider && obj.collidable) {
				// increase margins to make sure we hit bbox before collider
				let widened_bbox = obj.collider.bbox.widen(0.5 + movement.length()*2);
				if (!widened_bbox.intersectsPoint(obj.computeWorldModel(), position)) continue;

				// todo: do calculations in inverse player transform, so we dont have to do this expensive map
				let transformed = obj.collider.triangles.map(face => face.map(vert => obj.computeWorldModel().mulVec(vert)));
				
				for (let face of transformed) {
					let [v0, v1, v2] = face;
					let u = v1.sub(v0);
					let v = v2.sub(v0);
					let normal = u.cross(v).normalize();

					let dist = v0.sub(position).dot(normal) / movement.normalize().dot(normal);
					if (isNaN(dist)) dist = -1;
					let intersect = position.add(movement.normalize().mul(dist));

					if (dist >= 0.0 && dist <= movement.length()) {
						let signs = [0, 0, 0];
						for (let i=0; i<3; i++) {
							let p = intersect.sub(face[i]);
							let u = face[(i+1) % 3].sub(face[i]);
							let v = face[(i+2) % 3].sub(face[i]);
							let s = p.cross(u).dot(p.cross(v));
							signs[i] = s;
						}
						if (signs.every(s => s < 0)) {
							let c: Collision = {
								position: position,
								movement: movement,
								intersect: intersect,
								dist: dist,
								normal: normal,
							};
							collisions.push(c);
						}
					}
				}
			}
		}

		return collisions;
	}

}