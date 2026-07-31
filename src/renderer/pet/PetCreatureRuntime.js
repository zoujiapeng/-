import { sampleAction } from './actions.js';
import { range } from './random.js';
import { DEFAULT_POSE, mergePose } from './PetCreatureSupport.js';

export class RuntimeMethods {
  setSettings(settings) {
    this.settings = { ...this.settings, ...settings };
    const scale = Math.min(1.35, Math.max(0.7, this.settings.scale || 1));
    this.root.scale.setScalar(scale);
  }

  setPointer(normalizedX, normalizedY, active = true) {
    this.pointer.x = Math.min(1, Math.max(-1, normalizedX));
    this.pointer.y = Math.min(1, Math.max(-1, normalizedY));
    this.pointer.active = active;
  }

  setDragging(active, velocityX = 0, velocityY = 0) {
    this.drag.active = active;
    this.drag.velocityX = velocityX;
    this.drag.velocityY = velocityY;
  }

  setSleeping(value) {
    this.sleeping = Boolean(value);
  }

  startAction(action, context = {}) {
    if (!action) return;
    this.currentAction = action;
    this.actionElapsed = 0;
    this.actionContext = {
      ...this.actionContext,
      side: context.side || (this.pointer.x >= 0 ? 1 : -1),
      zone: context.zone || 'any',
      motion: this.settings.reducedMotion ? Math.min(0.72, this.settings.motion) : this.settings.motion,
      dragX: this.actionContext.dragX || 0,
      dragY: this.actionContext.dragY || 0,
      ...context
    };
    this.lastActionId = action.id;
  }

  stopAction() {
    this.currentAction = null;
    this.actionElapsed = 0;
  }

  isBusy() {
    return Boolean(this.currentAction);
  }

  getActiveAction() {
    return this.currentAction;
  }

  getHitTargets() {
    return this.hitTargets;
  }

  update(dt) {
    this.elapsed += dt;
    this.actionElapsed += this.currentAction ? dt : 0;

    const motion = this.settings.reducedMotion ? 0.55 : this.settings.motion || 1;
    const gazeTargetX = this.pointer.active && !this.sleeping ? this.pointer.x * 0.23 : 0;
    const gazeTargetY = this.pointer.active && !this.sleeping ? this.pointer.y * 0.14 : 0;
    const dragNormX = Math.min(1, Math.max(-1, this.drag.velocityX / 1350));
    const dragNormY = Math.min(1, Math.max(-1, this.drag.velocityY / 1350));
    this.fastSprings.setTargets({ gazeX: gazeTargetX, gazeY: gazeTargetY, dragX: dragNormX, dragY: dragNormY });
    const fast = this.fastSprings.step(dt);
    this.actionContext.dragX = fast.dragX;
    this.actionContext.dragY = fast.dragY;
    this.actionContext.motion = motion;

    let pose = { ...DEFAULT_POSE };
    const breathSpeed = this.sleeping ? 1.05 : 1.8;
    const breath = Math.sin(this.elapsed * breathSpeed) * (this.sleeping ? 0.028 : 0.016);
    pose.bodyY += breath * 0.2;
    pose.headY += breath * 0.16;
    pose.tailSwing += Math.sin(this.elapsed * 1.25) * (this.sleeping ? 0.05 : 0.09);
    pose.headYaw += fast.gazeX;
    pose.headPitch += -fast.gazeY;

    const idleNoise = Math.sin(this.elapsed * 0.37) * 0.014 + Math.sin(this.elapsed * 0.19 + 1.7) * 0.01;
    pose.bodyRoll += idleNoise;
    pose.headRoll -= idleNoise * 0.6;

    if (this.sleeping) {
      pose = mergePose(pose, {
        bodyY: -0.24,
        bodyPitch: 0.22,
        headPitch: 0.32,
        headRoll: 0.12,
        leftArmX: -0.48,
        rightArmX: -0.42,
        leftLegX: 0.28,
        rightLegX: 0.24,
        tailCurl: 0.72,
        tailLift: -0.16,
        eyeSquint: 1,
        sleeping: 1
      });
    }

    let actionStatus = { done: false, progress: 0, pose: {} };
    if (this.currentAction) {
      actionStatus = sampleAction(this.currentAction, this.actionElapsed, this.actionContext);
      pose = mergePose(pose, actionStatus.pose);
    }

    if (this.drag.active) {
      pose = mergePose(pose, {
        bodyRoll: -fast.dragX * 0.22,
        bodyPitch: fast.dragY * 0.16,
        headRoll: fast.dragX * 0.13,
        tailSwing: -fast.dragX * 0.38,
        tailLift: -fast.dragY * 0.22,
        earLeft: -Math.abs(fast.dragX) * 0.12,
        earRight: -Math.abs(fast.dragX) * 0.12
      });
    }

    this.updateBlink();
    const blink = this.getBlinkAmount();
    pose.eyeSquint = Math.max(pose.eyeSquint, blink);

    this.springs.setTargets(pose);
    const resolved = this.springs.step(dt);
    this.applyPose(resolved, fast, breath);

    let completed = null;
    if (this.currentAction && actionStatus.done) {
      completed = this.currentAction;
      if (Math.abs(resolved.bodyYaw) > Math.PI * 1.5) this.springs.springs.get('bodyYaw')?.snap(0);
      this.currentAction = null;
      this.actionElapsed = 0;
    }

    return {
      activeAction: this.currentAction,
      completed,
      pose: resolved,
      windowMotion: this.currentAction?.windowMotion ? resolved.walk : 0
    };
  }

  updateBlink() {
    if (this.sleeping) return;
    if (this.elapsed >= this.nextBlinkAt && this.blinkStartedAt < 0) this.blinkStartedAt = this.elapsed;
    if (this.blinkStartedAt >= 0 && this.elapsed - this.blinkStartedAt > 0.18) {
      this.blinkStartedAt = -1;
      this.nextBlinkAt = this.elapsed + range(this.random, 2.4, 6.3);
    }
  }

  getBlinkAmount() {
    if (this.sleeping) return 1;
    if (this.blinkStartedAt < 0) return 0;
    const t = (this.elapsed - this.blinkStartedAt) / 0.18;
    return Math.sin(Math.min(1, t) * Math.PI) * 0.96;
  }

  applyPose(p, fast, breath) {
    this.root.position.y = -0.18 + p.bodyY;
    this.bodyPivot.rotation.set(p.bodyPitch, p.bodyYaw, p.bodyRoll, 'XYZ');
    this.body.scale.y = 1.12 + breath;
    this.body.scale.x = 1.02 - breath * 0.18;

    this.headPivot.position.y = 1.02 + p.headY;
    this.headPivot.rotation.set(p.headPitch, p.headYaw, p.headRoll, 'XYZ');

    this.leftArmPivot.rotation.x = 0.08 + p.leftArmX;
    this.leftArmPivot.rotation.z = -0.08 + p.leftArmZ;
    this.rightArmPivot.rotation.x = 0.08 + p.rightArmX;
    this.rightArmPivot.rotation.z = 0.08 + p.rightArmZ;
    this.leftLegPivot.rotation.x = p.leftLegX;
    this.leftLegPivot.rotation.z = -0.025 + p.leftLegZ;
    this.rightLegPivot.rotation.x = p.rightLegX;
    this.rightLegPivot.rotation.z = 0.025 + p.rightLegZ;

    this.leftEarPivot.rotation.z = p.earLeft;
    this.rightEarPivot.rotation.z = p.earRight;

    const eyeOpen = Math.max(0.055, 1 - Math.min(1, p.eyeSquint));
    const eyeScale = 1 + p.eyeWide * 0.12;
    for (const eyeGroup of [this.leftEyeGroup, this.rightEyeGroup]) {
      eyeGroup.scale.set(eyeScale, eyeOpen * eyeScale, eyeScale);
      const iris = eyeGroup.userData.iris;
      iris.position.x = fast.gazeX * 0.11;
      iris.position.y = -fast.gazeY * 0.09;
    }

    const glow = 0.12 + p.glow * 1.6;
    this.materials.accent.emissiveIntensity = glow;
    this.materials.iris.emissiveIntensity = 0.52 + p.glow * 0.85 + p.eyeWide * 0.2;
    this.mouth.scale.y = 1 + p.glow * 0.25;

    const baseCurl = p.tailCurl;
    for (let i = 0; i < this.tailSegments.length; i += 1) {
      const segment = this.tailSegments[i];
      const phase = i / this.tailSegments.length;
      const lag = Math.sin(this.elapsed * 1.5 - i * 0.42) * 0.045;
      segment.rotation.z = 0.1 + p.tailLift * (0.15 + phase * 0.28) + baseCurl * (0.055 + phase * 0.085) + lag;
      segment.rotation.y = p.tailSwing * (0.1 + phase * 0.16) - fast.dragX * phase * 0.09;
    }

    const lift = Math.max(0, p.bodyY);
    const shadowScale = Math.max(0.55, 1 + p.shadowScale - lift * 0.35);
    this.shadow.scale.set(2.15 * shadowScale, 0.68 * shadowScale, 1);
    this.shadow.material.opacity = Math.max(0.12, 0.5 - lift * 0.32);
  }
}
