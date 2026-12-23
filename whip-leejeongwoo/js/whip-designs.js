/* 채찍 10종의 모양과 연출.
   seg: 줄 마디 하나(+y가 진행 방향, 길이 1), n 마디 수, fixed 마디를 늘이지 않음, twist(i) 마디 회전, bend 마디 위치 변형
   handle·tip: Builder에 그리고, 따로 움직일 부품은 돌려준다. tier는 0(+0~4), 1(+5~9), 2(+10)
   anim(w, dt): 매 프레임. w.hitT는 때린 뒤 지난 시간(때리기 전에는 -1) */
import { THREE, Builder, box, sph, dome, cyl, cone, capsule, torus, ico, disc } from './gfx.js';
import * as fx from './fx.js';
const PI = Math.PI, Y = new THREE.Vector3(0, 1, 0);
const turn = k => i => new THREE.Quaternion().setFromAxisAngle(Y, i * k);
const part = f => { const b = new Builder(); f(b); return b.build(); };
export const DESIGN = {};
