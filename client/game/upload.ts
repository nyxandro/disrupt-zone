/**
 * Быстрая заливка нарисованных холстов. Прямая копия холста в sRGB-текстуру идёт в Chrome через обычную память и стоит 30–40 мс на картинку 1024²,
 * а их у карты с полсотни. Поэтому кладём холст в простую текстуру (это копия внутри видеокарты) и перерисовываем её в нужную: 2–3 мс.
 */
import * as THREE from 'three';

const VERT = '#version 300 es\nvoid main() { gl_Position = vec4(vec2(gl_VertexID & 1, gl_VertexID >> 1) * 4. - 1., 0., 1.); }';
// Видеокарта при записи сама переводит цвет в sRGB, значит, отдать ей нужно линейный.
const FRAG = `#version 300 es
precision highp float; uniform sampler2D map; out vec4 color;
void main() { vec4 c = texelFetch(map, ivec2(gl_FragCoord.xy), 0); color = vec4(mix(c.rgb / 12.92, pow((c.rgb + .055) / 1.055, vec3(2.4)), step(.04045, c.rgb)), c.a); }`;

/** Нужная нам разновидность вызова: весь холст в начало текстуры. */
type Sub = (this: WebGL2RenderingContext, target: number, level: number, x: number, y: number, format: number, type: number, from: HTMLCanvasElement) => void;

export class Uploader {
  private readonly gl: WebGL2RenderingContext;
  private readonly program: WebGLProgram;
  private readonly frame: WebGLFramebuffer;
  private readonly empty: WebGLVertexArrayObject;
  /** Всё, что лежит в видеокарте нашими стараниями. */
  private readonly held = new Set<THREE.Texture>();

  constructor(private readonly renderer: THREE.WebGLRenderer) {
    const gl = (this.gl = renderer.getContext() as WebGL2RenderingContext), p = (this.program = gl.createProgram());
    for (const [kind, text] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const s = gl.createShader(kind);
      if (!s) throw new Error('UPLOAD_SHADER_FAILED: видеокарта не дала собрать шейдер заливки');
      gl.shaderSource(s, text); gl.compileShader(s); gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    this.frame = gl.createFramebuffer(); this.empty = gl.createVertexArray();
  }

  /** Рисунки материалов под root. */
  private static under(root: THREE.Object3D, list: Set<THREE.Texture>): void {
    const look = (v: unknown) => { const t = v as THREE.Texture | null; if (t?.isTexture && t.image && t.version > 0 && !(t as THREE.CubeTexture).isCubeTexture) list.add(t); };
    root.traverse((o) => {
      const { material } = o as THREE.Mesh;
      for (const m of Array.isArray(material) ? material : material ? [material] : []) {
        for (const v of Object.values(m)) look(v);
        for (const u of Object.values((m as THREE.ShaderMaterial).uniforms ?? {})) look(u?.value);
      }
    });
  }

  /** Освободить в видеокарте рисунки, которых под roots нет: прошлые карты. Сами холсты целы, и понадобись рисунок снова — он зальётся заново. */
  trim(roots: THREE.Object3D[]): void {
    const used = new Set<THREE.Texture>();
    for (const r of roots) Uploader.under(r, used);
    for (const t of this.held) if (!used.has(t)) { t.dispose(); this.held.delete(t); }
  }

  /** Залить все рисунки материалов под root. Звать только между кадрами: состояние three после этого сбрасывается. */
  upload(root: THREE.Object3D): void {
    const list = new Set<THREE.Texture>();
    Uploader.under(root, list);
    for (const t of list) this.held.add(t);
    const { gl, renderer } = this, fresh = [...list].filter((t) => (renderer.properties.get(t) as { __version?: number }).__version !== t.version);
    if (!fresh.length) return;
    const plain = gl.texSubImage2D;
    try {
      for (const t of fresh) {
        const canvas = t.image instanceof HTMLCanvasElement && t.colorSpace === THREE.SRGBColorSpace && t.format === THREE.RGBAFormat && t.type === THREE.UnsignedByteType;
        gl.texSubImage2D = canvas ? (() => this.pour(t.image as HTMLCanvasElement, plain as Sub)) as unknown as typeof plain : plain;
        renderer.initTexture(t);
      }
    } finally { gl.texSubImage2D = plain; }
    renderer.resetState();
    gl.flush();
  }

  /** Вместо texSubImage2D: нужная текстура уже привязана и пуста, перевороты и прочее three уже настроил. */
  private pour(canvas: HTMLCanvasElement, plain: Sub): void {
    const { gl } = this, to = gl.getParameter(gl.TEXTURE_BINDING_2D) as WebGLTexture, tmp = gl.createTexture(), { width: w, height: h } = canvas;
    gl.bindTexture(gl.TEXTURE_2D, tmp);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    plain.call(gl, gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, to, 0);
    for (const x of [gl.BLEND, gl.DEPTH_TEST, gl.CULL_FACE, gl.SCISSOR_TEST, gl.STENCIL_TEST, gl.POLYGON_OFFSET_FILL, gl.SAMPLE_ALPHA_TO_COVERAGE]) gl.disable(x);
    gl.colorMask(true, true, true, true); gl.viewport(0, 0, w, h);
    gl.useProgram(this.program); gl.bindVertexArray(this.empty);
    gl.uniform1i(gl.getUniformLocation(this.program, 'map'), (gl.getParameter(gl.ACTIVE_TEXTURE) as number) - gl.TEXTURE0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindVertexArray(null);
    gl.bindTexture(gl.TEXTURE_2D, to); gl.deleteTexture(tmp);
  }
}
