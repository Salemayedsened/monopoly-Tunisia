import { RegionId } from '../types/game';
import { laughterPlayer } from './laughterPlayer';

/**
 * SoundEngine strictly routes meaningful gameplay events to the user's
 * 7 pre-recorded Tunisian audio clips via laughterPlayer (no WebAudio
 * synthetic tones, no generated speech, no overlapping clips).
 */
class SoundEngine {
  public muted = false;
  public sfxMuted = false;
  public sfxVolume = 0.85;

  private trigger(category: 'buy' | 'win' | 'loss' | 'jail' | 'surprise', cooldownMs = 1100) {
    if (this.muted || this.sfxMuted || this.sfxVolume <= 0.001) return;
    laughterPlayer.playCategory(category, cooldownMs);
  }

  // Subtle UI clicks remain silent so voice SFX clips only play on real gameplay events
  click() {}
  phoneClick() {}
  step(_region: RegionId = 'urban') {}
  diceBounce() {}
  thunder() {}
  animalCall(_region: RegionId) {}
  desertWindGust() {}
  engineRev() {}
  robotBeep() {}
  robotExpression(_mood?: 'warm' | 'laughing' | 'excitement' | 'surprise' | 'anger' | 'shouting') {}

  dice() {
    this.trigger('surprise', 3500);
  }

  coin() {
    this.trigger('win', 1400);
  }

  buy() {
    this.trigger('buy', 900);
  }

  build() {
    this.trigger('buy', 900);
  }

  card() {
    this.trigger('surprise', 1200);
  }

  jail() {
    this.trigger('jail', 900);
  }

  lottery() {
    this.trigger('win', 900);
  }

  win() {
    this.trigger('win', 400);
  }

  victoryGoldenFanfare() {
    this.trigger('win', 400);
  }

  celebrate() {
    this.trigger('win', 1200);
  }

  grumble() {
    this.trigger('loss', 1000);
  }

  carHorn() {
    this.trigger('surprise', 2000);
  }

  oudFlourish() {
    this.trigger('win', 1500);
  }

  archPass() {
    this.trigger('win', 2200);
  }

  policeWhistle() {
    this.trigger('jail', 1200);
  }

  jailDoorKeys() {
    this.trigger('jail', 1200);
  }

  camelCall() {
    this.trigger('surprise', 2000);
  }

  tramBell() {
    this.trigger('surprise', 2000);
  }

  harborHorn() {
    this.trigger('surprise', 2000);
  }

  teaPour() {
    this.trigger('surprise', 1600);
  }

  waterSplash() {
    this.trigger('surprise', 1400);
  }

  crateThud() {
    this.trigger('buy', 1400);
  }

  welcomeTunisianFanfare() {
    this.trigger('win', 1000);
  }

  mezouedWedding() {
    this.trigger('win', 1000);
  }

  ramadanChime() {
    this.trigger('surprise', 1000);
  }

  kickGoal() {
    this.trigger('win', 1000);
  }

  kickSave() {
    this.trigger('loss', 1200);
  }

  treasureDig() {
    this.trigger('surprise', 1600);
  }

  treasureFound() {
    this.trigger('win', 900);
  }

  fishingCast() {
    this.trigger('surprise', 2000);
  }

  fishingCatch() {
    this.trigger('win', 1000);
  }
}

export const sound = new SoundEngine();
