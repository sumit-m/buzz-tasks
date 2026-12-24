const load = (React) => {
const ReactDOM = {
  unstable_batchedUpdates: (run, value) => run(value),
  createPortal: (children) => children,
};
var plugin = (function(exports, react, react_dom) {

Object.defineProperty(exports, Symbol.toStringTag, { value: 'Module' });
// \0rolldown/runtime.js
	var __create = Object.create;
	var __defProp = Object.defineProperty;
	var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
	var __getOwnPropNames = Object.getOwnPropertyNames;
	var __getProtoOf = Object.getPrototypeOf;
	var __hasOwnProp = Object.prototype.hasOwnProperty;
	var __copyProps = (to, from, except, desc) => {
		if (from && typeof from === "object" || typeof from === "function") {
			for (let key of __getOwnPropNames(from)) {
				if (!__hasOwnProp.call(to, key) && key !== except) {
					desc = __getOwnPropDesc(from, key);
					__defProp(to, key, {
						get: desc && desc.get && !desc.configurable ? desc.get : () => from[key],
						enumerable: !desc || desc.enumerable
					});
				}
			}
		}
		return to;
	};
	var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(isNodeMode || !mod || !mod.__esModule || !__hasOwnProp.call(mod, "default") ? __defProp(target, "default", {
		value: mod,
		enumerable: true
	}) : target, mod));

let react$1 = __toESM(react, 1);
react = __toESM(react);

// src/order.ts
/** Positions in a lane as text that sorts, so moving a task saves that task
	* alone: there is always room for one more between any two. */
	const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
	const digit = (position, at) => Math.max(0, DIGITS.indexOf(position[at] ?? "0"));
	/** A position after `before` and ahead of `after`; either may be missing. */
	function between(before = "", after = "") {
		if (!after || before >= after) return following(before);
		let shared = "";
		for (let at = 0;; at++) {
			const low = digit(before, at);
			const high = at < after.length && after.startsWith(shared) ? digit(after, at) : 36;
			if (high - low > 1) return shared + DIGITS[Math.floor((low + high) / 2)];
			shared += DIGITS[low];
		}
	}
	/** The next position after the last one, kept short as a lane grows. */
	function following(last) {
		if (!last) return "i";
		const next = DIGITS[digit(last, last.length - 1) + 1];
		return next ? last.slice(0, -1) + next : `${last}1`;
	}

// node_modules/.pnpm/@noble+hashes@2.0.1/node_modules/@noble/hashes/utils.js
/**
	* Utilities for hex, bytes, CSPRNG.
	* @module
	*/
	/*! noble-hashes - MIT License (c) 2022 Paul Miller (paulmillr.com) */
	/** Checks if something is Uint8Array. Be careful: nodejs Buffer will return true. */
	function isBytes(a) {
		return a instanceof Uint8Array || ArrayBuffer.isView(a) && a.constructor.name === "Uint8Array";
	}
	/** Asserts something is Uint8Array. */
	function abytes(value, length, title = "") {
		const bytes = isBytes(value);
		const len = value?.length;
		const needsLen = length !== void 0;
		if (!bytes || needsLen && len !== length) {
			const prefix = title && `"${title}" `;
			const ofLen = needsLen ? ` of length ${length}` : "";
			const got = bytes ? `length=${len}` : `type=${typeof value}`;
			throw new Error(prefix + "expected Uint8Array" + ofLen + ", got " + got);
		}
		return value;
	}
	/** Asserts a hash instance has not been destroyed / finished */
	function aexists(instance, checkFinished = true) {
		if (instance.destroyed) throw new Error("Hash instance has been destroyed");
		if (checkFinished && instance.finished) throw new Error("Hash#digest() has already been called");
	}
	/** Asserts output is properly-sized byte array */
	function aoutput(out, instance) {
		abytes(out, void 0, "digestInto() output");
		const min = instance.outputLen;
		if (out.length < min) throw new Error("\"digestInto() output\" expected to be of length >=" + min);
	}
	/** Zeroize a byte array. Warning: JS provides no guarantees. */
	function clean(...arrays) {
		for (let i = 0; i < arrays.length; i++) arrays[i].fill(0);
	}
	/** Create DataView of an array for easy byte-level manipulation. */
	function createView(arr) {
		return new DataView(arr.buffer, arr.byteOffset, arr.byteLength);
	}
	/** The rotate right (circular right shift) operation for uint32 */
	function rotr(word, shift) {
		return word << 32 - shift | word >>> shift;
	}
	const hasHexBuiltin = /* @__PURE__ */ (() => typeof Uint8Array.from([]).toHex === "function" && typeof Uint8Array.fromHex === "function")();
	const hexes = /* @__PURE__ */ Array.from({ length: 256 }, (_, i) => i.toString(16).padStart(2, "0"));
	/**
	* Convert byte array to hex string. Uses built-in function, when available.
	* @example bytesToHex(Uint8Array.from([0xca, 0xfe, 0x01, 0x23])) // 'cafe0123'
	*/
	function bytesToHex(bytes) {
		abytes(bytes);
		if (hasHexBuiltin) return bytes.toHex();
		let hex = "";
		for (let i = 0; i < bytes.length; i++) hex += hexes[bytes[i]];
		return hex;
	}
	/**
	* Converts string to bytes using UTF8 encoding.
	* Built-in doesn't validate input to be string: we do the check.
	* @example utf8ToBytes('abc') // Uint8Array.from([97, 98, 99])
	*/
	function utf8ToBytes(str) {
		if (typeof str !== "string") throw new Error("string expected");
		return new Uint8Array(new TextEncoder().encode(str));
	}
	/** Creates function with outputLen, blockLen, create properties from a class constructor. */
	function createHasher(hashCons, info = {}) {
		const hashC = (msg, opts) => hashCons(opts).update(msg).digest();
		const tmp = hashCons(void 0);
		hashC.outputLen = tmp.outputLen;
		hashC.blockLen = tmp.blockLen;
		hashC.create = (opts) => hashCons(opts);
		Object.assign(hashC, info);
		return Object.freeze(hashC);
	}
	/** Creates OID opts for NIST hashes, with prefix 06 09 60 86 48 01 65 03 04 02. */
	const oidNist = (suffix) => ({ oid: Uint8Array.from([
		6,
		9,
		96,
		134,
		72,
		1,
		101,
		3,
		4,
		2,
		suffix
	]) });

// node_modules/.pnpm/@noble+hashes@2.0.1/node_modules/@noble/hashes/_md.js
/**
	* Internal Merkle-Damgard hash utils.
	* @module
	*/
	/** Choice: a ? b : c */
	function Chi(a, b, c) {
		return a & b ^ ~a & c;
	}
	/** Majority function, true if any two inputs is true. */
	function Maj(a, b, c) {
		return a & b ^ a & c ^ b & c;
	}
	/**
	* Merkle-Damgard hash construction base class.
	* Could be used to create MD5, RIPEMD, SHA1, SHA2.
	*/
	var HashMD = class {
		blockLen;
		outputLen;
		padOffset;
		isLE;
		buffer;
		view;
		finished = false;
		length = 0;
		pos = 0;
		destroyed = false;
		constructor(blockLen, outputLen, padOffset, isLE) {
			this.blockLen = blockLen;
			this.outputLen = outputLen;
			this.padOffset = padOffset;
			this.isLE = isLE;
			this.buffer = new Uint8Array(blockLen);
			this.view = createView(this.buffer);
		}
		update(data) {
			aexists(this);
			abytes(data);
			const { view, buffer, blockLen } = this;
			const len = data.length;
			for (let pos = 0; pos < len;) {
				const take = Math.min(blockLen - this.pos, len - pos);
				if (take === blockLen) {
					const dataView = createView(data);
					for (; blockLen <= len - pos; pos += blockLen) this.process(dataView, pos);
					continue;
				}
				buffer.set(data.subarray(pos, pos + take), this.pos);
				this.pos += take;
				pos += take;
				if (this.pos === blockLen) {
					this.process(view, 0);
					this.pos = 0;
				}
			}
			this.length += data.length;
			this.roundClean();
			return this;
		}
		digestInto(out) {
			aexists(this);
			aoutput(out, this);
			this.finished = true;
			const { buffer, view, blockLen, isLE } = this;
			let { pos } = this;
			buffer[pos++] = 128;
			clean(this.buffer.subarray(pos));
			if (this.padOffset > blockLen - pos) {
				this.process(view, 0);
				pos = 0;
			}
			for (let i = pos; i < blockLen; i++) buffer[i] = 0;
			view.setBigUint64(blockLen - 8, BigInt(this.length * 8), isLE);
			this.process(view, 0);
			const oview = createView(out);
			const len = this.outputLen;
			if (len % 4) throw new Error("_sha2: outputLen must be aligned to 32bit");
			const outLen = len / 4;
			const state = this.get();
			if (outLen > state.length) throw new Error("_sha2: outputLen bigger than state");
			for (let i = 0; i < outLen; i++) oview.setUint32(4 * i, state[i], isLE);
		}
		digest() {
			const { buffer, outputLen } = this;
			this.digestInto(buffer);
			const res = buffer.slice(0, outputLen);
			this.destroy();
			return res;
		}
		_cloneInto(to) {
			to ||= new this.constructor();
			to.set(...this.get());
			const { blockLen, buffer, length, finished, destroyed, pos } = this;
			to.destroyed = destroyed;
			to.finished = finished;
			to.length = length;
			to.pos = pos;
			if (length % blockLen) to.buffer.set(buffer);
			return to;
		}
		clone() {
			return this._cloneInto();
		}
	};
	/**
	* Initial SHA-2 state: fractional parts of square roots of first 16 primes 2..53.
	* Check out `test/misc/sha2-gen-iv.js` for recomputation guide.
	*/
	/** Initial SHA256 state. Bits 0..32 of frac part of sqrt of primes 2..19 */
	const SHA256_IV = /* @__PURE__ */ Uint32Array.from([
		0x6a09e667,
		0xbb67ae85,
		0x3c6ef372,
		0xa54ff53a,
		0x510e527f,
		0x9b05688c,
		528734635,
		0x5be0cd19
	]);

// node_modules/.pnpm/@noble+hashes@2.0.1/node_modules/@noble/hashes/sha2.js
/**
	* SHA2 hash function. A.k.a. sha256, sha384, sha512, sha512_224, sha512_256.
	* SHA256 is the fastest hash implementable in JS, even faster than Blake3.
	* Check out [RFC 4634](https://www.rfc-editor.org/rfc/rfc4634) and
	* [FIPS 180-4](https://nvlpubs.nist.gov/nistpubs/FIPS/NIST.FIPS.180-4.pdf).
	* @module
	*/
	/**
	* Round constants:
	* First 32 bits of fractional parts of the cube roots of the first 64 primes 2..311)
	*/
	const SHA256_K = /* @__PURE__ */ Uint32Array.from([
		0x428a2f98,
		0x71374491,
		0xb5c0fbcf,
		0xe9b5dba5,
		961987163,
		0x59f111f1,
		0x923f82a4,
		0xab1c5ed5,
		0xd807aa98,
		310598401,
		607225278,
		0x550c7dc3,
		0x72be5d74,
		0x80deb1fe,
		0x9bdc06a7,
		0xc19bf174,
		0xe49b69c1,
		0xefbe4786,
		0xfc19dc6,
		604807628,
		770255983,
		0x4a7484aa,
		0x5cb0a9dc,
		0x76f988da,
		0x983e5152,
		0xa831c66d,
		0xb00327c8,
		0xbf597fc7,
		0xc6e00bf3,
		0xd5a79147,
		0x6ca6351,
		338241895,
		666307205,
		773529912,
		0x4d2c6dfc,
		0x53380d13,
		0x650a7354,
		0x766a0abb,
		0x81c2c92e,
		0x92722c85,
		0xa2bfe8a1,
		0xa81a664b,
		0xc24b8b70,
		0xc76c51a3,
		0xd192e819,
		0xd6990624,
		0xf40e3585,
		275423344,
		430227734,
		506948616,
		659060556,
		883997877,
		958139571,
		0x4ed8aa4a,
		0x5b9cca4f,
		0x682e6ff3,
		0x748f82ee,
		0x78a5636f,
		0x84c87814,
		0x8cc70208,
		0x90befffa,
		0xa4506ceb,
		0xbef9a3f7,
		0xc67178f2
	]);
	/** Reusable temporary buffer. "W" comes straight from spec. */
	const SHA256_W = /* @__PURE__ */ new Uint32Array(64);
	/** Internal 32-byte base SHA2 hash class. */
	var SHA2_32B = class extends HashMD {
		constructor(outputLen) {
			super(64, outputLen, 8, false);
		}
		get() {
			const { A, B, C, D, E, F, G, H } = this;
			return [
				A,
				B,
				C,
				D,
				E,
				F,
				G,
				H
			];
		}
		set(A, B, C, D, E, F, G, H) {
			this.A = A | 0;
			this.B = B | 0;
			this.C = C | 0;
			this.D = D | 0;
			this.E = E | 0;
			this.F = F | 0;
			this.G = G | 0;
			this.H = H | 0;
		}
		process(view, offset) {
			for (let i = 0; i < 16; i++, offset += 4) SHA256_W[i] = view.getUint32(offset, false);
			for (let i = 16; i < 64; i++) {
				const W15 = SHA256_W[i - 15];
				const W2 = SHA256_W[i - 2];
				const s0 = rotr(W15, 7) ^ rotr(W15, 18) ^ W15 >>> 3;
				const s1 = rotr(W2, 17) ^ rotr(W2, 19) ^ W2 >>> 10;
				SHA256_W[i] = s1 + SHA256_W[i - 7] + s0 + SHA256_W[i - 16] | 0;
			}
			let { A, B, C, D, E, F, G, H } = this;
			for (let i = 0; i < 64; i++) {
				const sigma1 = rotr(E, 6) ^ rotr(E, 11) ^ rotr(E, 25);
				const T1 = H + sigma1 + Chi(E, F, G) + SHA256_K[i] + SHA256_W[i] | 0;
				const T2 = (rotr(A, 2) ^ rotr(A, 13) ^ rotr(A, 22)) + Maj(A, B, C) | 0;
				H = G;
				G = F;
				F = E;
				E = D + T1 | 0;
				D = C;
				C = B;
				B = A;
				A = T1 + T2 | 0;
			}
			A = A + this.A | 0;
			B = B + this.B | 0;
			C = C + this.C | 0;
			D = D + this.D | 0;
			E = E + this.E | 0;
			F = F + this.F | 0;
			G = G + this.G | 0;
			H = H + this.H | 0;
			this.set(A, B, C, D, E, F, G, H);
		}
		roundClean() {
			clean(SHA256_W);
		}
		destroy() {
			this.set(0, 0, 0, 0, 0, 0, 0, 0);
			clean(this.buffer);
		}
	};
	/** Internal SHA2-256 hash class. */
	var _SHA256 = class extends SHA2_32B {
		A = SHA256_IV[0] | 0;
		B = SHA256_IV[1] | 0;
		C = SHA256_IV[2] | 0;
		D = SHA256_IV[3] | 0;
		E = SHA256_IV[4] | 0;
		F = SHA256_IV[5] | 0;
		G = SHA256_IV[6] | 0;
		H = SHA256_IV[7] | 0;
		constructor() {
			super(32);
		}
	};
	/**
	* SHA2-256 hash function from RFC 4634. In JS it's the fastest: even faster than Blake3. Some info:
	*
	* - Trying 2^128 hashes would get 50% chance of collision, using birthday attack.
	* - BTC network is doing 2^70 hashes/sec (2^95 hashes/year) as per 2025.
	* - Each sha256 hash is executing 2^18 bit operations.
	* - Good 2024 ASICs can do 200Th/sec with 3500 watts of power, corresponding to 2^36 hashes/joule.
	*/
	const sha256 = /* @__PURE__ */ createHasher(() => new _SHA256(), /* @__PURE__ */ oidNist(1));

// src/record.ts
/** NIP-AR artifacts (kind 45010), the records everything is kept in: each
	* save is a whole revision that names the one before it. */
	const RECORD_KIND = 45010;
	const tag = (event, name) => event.tags.find((entry) => entry[0] === name)?.[1];
	const recordOf = (event) => tag(event, "d") ?? "";
	const isDeletion = (event) => tag(event, "op") === "delete";
	const ENVELOPE = /* @__PURE__ */ new Set([
		"ar",
		"d",
		"h",
		"type",
		"title",
		"op",
		"prev",
		"root"
	]);
	/** Tags that belong to one signature or one text, never copied to the next. */
	const NOT_KEPT = /* @__PURE__ */ new Set(["auth", "preview"]);
	/** The next revision of `head`, or the first one. A deleted record comes back
	* as a restore. Tags on `head` that neither the envelope nor `owned` names are
	* kept, as another client may have put them there. */
	function revision(at, head, next, owned = /* @__PURE__ */ new Set()) {
		const kept = (head?.tags ?? []).filter(([name = ""]) => !ENVELOPE.has(name) && !NOT_KEPT.has(name) && !owned.has(name));
		return {
			kind: RECORD_KIND,
			content: next.content,
			tags: [
				...envelope(at, !head ? "create" : isDeletion(head) ? "restore" : "update"),
				["title", next.title],
				...head ? [["prev", head.id]] : [],
				...next.root ? [["root", next.root]] : [],
				...next.tags,
				...kept.map((entry) => [...entry])
			]
		};
	}
	function deletion(head) {
		const root = tag(head, "root");
		return {
			kind: RECORD_KIND,
			content: "",
			tags: [
				...envelope({
					channel: tag(head, "h") ?? "",
					type: tag(head, "type") ?? "",
					id: recordOf(head)
				}, "delete"),
				["prev", head.id],
				...root ? [["root", root]] : []
			]
		};
	}
	const envelope = ({ channel, type, id }, op) => [
		["ar", "1"],
		["d", id],
		["h", channel],
		["type", type],
		["op", op]
	];
	/** NIP-AR's derived identity: everyone who makes the record `key` of `type` in
	* `channel` arrives at the same id, so only one of them can create it. */
	function derivedId(channel, type, key) {
		const hash = bytesToHex(sha256(utf8ToBytes(`nip-ar-artifact\0${channel}\0${type}\0${key}`)));
		const variant = (Number.parseInt(hash.slice(16, 18), 16) & 63 | 128).toString(16).padStart(2, "0");
		return [
			hash.slice(0, 8),
			hash.slice(8, 12),
			`8${hash.slice(13, 16)}`,
			`${variant}${hash.slice(18, 20)}`,
			hash.slice(20, 32)
		].join("-");
	}
	const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
	/** A record's content, or undefined when it isn't a JSON object. */
	function contentOf(event) {
		try {
			const value = JSON.parse(event.content);
			return isObject(value) ? value : void 0;
		} catch {
			return;
		}
	}
	/** Revisions from first to last by what each one replaced: signers choose
	* their own `created_at`, so it doesn't order them. */
	function inOrder(revisions) {
		const after = new Map(revisions.map((event) => [tag(event, "prev"), event]));
		const known = new Set(revisions.map(({ id }) => id));
		let next = revisions.find((event) => {
			const previous = tag(event, "prev");
			return previous === void 0 || !known.has(previous);
		});
		const ordered = [];
		while (next && ordered.length < revisions.length) {
			ordered.push(next);
			next = after.get(next.id);
		}
		return ordered;
	}
	/** Brings a deleted record back as `last`, its revision before the deletion. */
	function restoration(deleted, last) {
		return revision({
			channel: tag(last, "h") ?? "",
			type: tag(last, "type") ?? "",
			id: recordOf(last)
		}, deleted, {
			title: tag(last, "title") ?? "",
			root: tag(last, "root"),
			content: last.content,
			tags: last.tags.filter(([name = ""]) => !ENVELOPE.has(name) && !NOT_KEPT.has(name)).map((entry) => [...entry])
		});
	}

// src/roles.ts
	const ACTIONS = [
		"addTasks",
		"editTasks",
		"deleteTasks",
		"editLabels",
		"deleteLabels",
		"changeLanes"
	];
	const DEFAULT_PERMISSIONS = {
		addTasks: "everyone",
		editTasks: "everyone",
		deleteTasks: "admins",
		editLabels: "admins",
		deleteLabels: "admins",
		changeLanes: "admins"
	};
	const isAdmin = (role) => role === "owner" || role === "admin";
	/** Whether `role` may do `action`. Changing permissions is always the owner's
	* and admins'; without a role, or as a guest, nothing is allowed. */
	function may(role, action, permissions) {
		if (isAdmin(role)) return true;
		if (role !== "member" && role !== "bot") return false;
		return action !== "changePermissions" && permissions[action] === "everyone";
	}
	/** The relay-signed member list (kind 39002). */
	const rosterOf = (event) => new Map(event?.tags.flatMap(([name, pubkey, , role]) => name === "p" && pubkey ? [[pubkey, role || "member"]] : []));
	const PUT_MEMBER = 9e3;
	const REMOVED = 9001;
	const JOINED = 9021;
	const LEFT = 9022;
	/** The channel's own record of who had which role when. */
	const CREATED = 9007;
	const MEMBER_CHANGES = [PUT_MEMBER, REMOVED];
	const OWN_CHANGES = [JOINED, LEFT];
	/** The role `pubkey` had at `time`, from those events. */
	function roleAt(changes, pubkey, time) {
		let role;
		for (const event of [...changes].sort((a, b) => a.created_at - b.created_at)) {
			if (event.created_at > time) break;
			if (event.pubkey === pubkey && event.kind === 9007) role = "owner";
			else if (event.pubkey === pubkey && event.kind === LEFT) role = void 0;
			else if (event.pubkey === pubkey && event.kind === JOINED) role ??= "member";
			else if (!MEMBER_CHANGES.includes(event.kind)) continue;
			else if (tag(event, "p") === pubkey) role = event.kind === PUT_MEMBER ? tag(event, "role") ?? "member" : void 0;
		}
		return role;
	}

// src/settings.ts
/** What a channel sets for its tasks: lanes, permissions, labels, modules. */
	const LANE_TYPES = [
		"backlog",
		"todo",
		"doing",
		"done",
		"canceled"
	];
	const STATUS_OF = {
		backlog: "open",
		todo: "open",
		doing: "active",
		done: "done",
		canceled: "canceled"
	};
	const DEFAULT_LANES = {
		lanes: [
			{
				id: "backlog",
				name: "Backlog",
				type: "backlog"
			},
			{
				id: "todo",
				name: "To do",
				type: "todo"
			},
			{
				id: "doing",
				name: "In progress",
				type: "doing"
			},
			{
				id: "review",
				name: "Review",
				type: "doing"
			},
			{
				id: "done",
				name: "Done",
				type: "done"
			},
			{
				id: "canceled",
				name: "Canceled",
				type: "canceled"
			}
		],
		moved: {}
	};
	const isUnfinished = ({ type }) => type !== "done" && type !== "canceled";
	const hasWhatItNeeds = (lanes) => lanes.some(({ type }) => type === "done") && lanes.some(isUnfinished);
	/** Another client's lanes as far as they can be used, or undefined when tasks
	* would have nowhere to be. */
	function lanesOf(event) {
		const content = contentOf(event);
		if (!Array.isArray(content?.lanes)) return void 0;
		const seen = /* @__PURE__ */ new Set();
		const lanes = content.lanes.flatMap((lane) => {
			if (!isObject(lane)) return [];
			const { id, name, type } = lane;
			if (typeof id !== "string" || typeof name !== "string" || seen.has(id)) return [];
			if (!LANE_TYPES.includes(type)) return [];
			seen.add(id);
			return [{
				id,
				name,
				type
			}];
		});
		if (!hasWhatItNeeds(lanes)) return void 0;
		const moved = isObject(content.moved) ? content.moved : {};
		return {
			lanes,
			moved: Object.fromEntries(Object.entries(moved).filter((entry) => typeof entry[1] === "string"))
		};
	}
	/** The lane a task is in: its own, the one its deleted lane's tasks went to,
	* or, for a task from another client, the first that fits its status. */
	function laneFor({ lanes, moved }, task) {
		const visited = /* @__PURE__ */ new Set();
		for (let id = task.lane; id && !visited.has(id); id = moved[id]) {
			visited.add(id);
			const lane = lanes.find((other) => other.id === id);
			if (lane) return lane;
		}
		const fitting = task.status === "open" ? ["todo", "backlog"] : task.status === "active" ? ["doing"] : [task.status, "done"];
		for (const type of fitting) {
			const lane = lanes.find((other) => other.type === type);
			if (lane) return lane;
		}
		return lanes.find(isUnfinished) ?? lanes[0];
	}
	const place = (lanes, lane, before) => {
		const rest = lanes.filter(({ id }) => id !== lane.id);
		const at = rest.findIndex(({ id }) => id === before);
		return rest.toSpliced(at === -1 ? rest.length : at, 0, lane);
	};
	function changeLanes(current, change) {
		const lane = (id) => {
			const found = current.lanes.find((other) => other.id === id);
			if (!found) throw new Error("This lane was deleted.");
			return found;
		};
		const having = (lanes, moved = current.moved) => {
			if (!hasWhatItNeeds(lanes)) throw new Error("Keep one lane for finished tasks and one for others.");
			return {
				lanes,
				moved
			};
		};
		if ("add" in change) return having(place(current.lanes, change.add, change.before));
		if ("move" in change) return having(place(current.lanes, lane(change.move), change.before));
		if ("remove" in change) {
			const { remove, tasksTo } = change;
			if (lane(remove) === lane(tasksTo)) throw new Error("Choose another lane for its tasks.");
			return having(current.lanes.filter(({ id }) => id !== remove), {
				...current.moved,
				[remove]: tasksTo
			});
		}
		const changed = "rename" in change ? {
			...lane(change.rename),
			name: named(change.name)
		} : {
			...lane(change.retype),
			type: change.type
		};
		return having(current.lanes.map((other) => other.id === changed.id ? changed : other));
	}
	function permissionsOf(event) {
		const content = contentOf(event);
		if (!content) return void 0;
		const audience = (action) => {
			const value = content[action];
			return value === "everyone" || value === "admins" ? value : DEFAULT_PERMISSIONS[action];
		};
		return Object.fromEntries(ACTIONS.map((action) => [action, audience(action)]));
	}
	/** The names of the app's own tints. */
	const COLORS = [
		"blue",
		"green",
		"yellow",
		"red",
		"teal",
		"purple",
		"orange",
		"pink",
		"indigo",
		"gray"
	];
	/** What a label or module is called; undefined when it can't be read. */
	function nameOf(event) {
		const name = contentOf(event)?.name;
		return typeof name === "string" && name.trim() ? name : void 0;
	}
	function moduleOf(event) {
		const name = nameOf(event);
		const { archived, description } = contentOf(event) ?? {};
		return name ? {
			id: recordOf(event),
			name,
			description: typeof description === "string" ? description : "",
			archived: archived === true
		} : void 0;
	}
	function labelOf(event) {
		const name = nameOf(event);
		const color = contentOf(event)?.color;
		return name ? {
			id: recordOf(event),
			name,
			color: COLORS.includes(color) ? color : "gray"
		} : void 0;
	}
	/** The colour the fewest labels have, in the order of `COLORS`. */
	function nextColor(labels) {
		const uses = (color) => labels.filter((label) => label.color === color).length;
		return COLORS.reduce((best, color) => uses(color) < uses(best) ? color : best);
	}
	/** One line, as a title or name is kept. */
	function named(text) {
		const name = text.replace(/\s+/g, " ").trim();
		if (!name) throw new Error("Enter a name.");
		if (new TextEncoder().encode(name).length > 512) throw new Error("This name is too long.");
		return name;
	}
	const sameName = (a, b) => a.toLowerCase() === b.toLowerCase();
	/** `content` with `fields` changed: what other versions added stays. */
	const withFields = (content, fields) => JSON.stringify({
		version: 1,
		...content,
		...fields
	});

// src/relations.ts
/** What a task is linked to: other tasks of the channel, and addresses. */
	const RELATIONS = [
		"blocks",
		"blockedBy",
		"relates"
	];
	const FROM_THE_OTHER = {
		blocks: "blockedBy",
		blockedBy: "blocks",
		relates: "relates"
	};
	const GITHUB = /^https:\/\/github\.com\/([^/]+)\/([^/]+)\/(pull|issues)\/(\d+)\/?$/i;
	const LINEAR = /^https:\/\/linear\.app\/[^/]+\/issue\/([a-z0-9]+-\d+)(\/|$)/i;
	/** `address` under the key NIP-TK gives it, so every client writes the same
	* one; undefined when it is no link. */
	function refOf(address) {
		const text = address.trim();
		if (!URL.canParse(text) || /[\s<>]/.test(text)) return void 0;
		const url = new URL(text);
		if (url.protocol === "buzz:") return { key: `url:${url.href}` };
		if (url.protocol !== "https:" && url.protocol !== "http:") return void 0;
		const { href } = url;
		url.hash = "";
		const [, owner, repo, kind, number] = GITHUB.exec(url.href) ?? [];
		if (owner && repo) return {
			key: `github:${kind === "pull" ? "pr" : "issue"}:${`${owner}/${repo}`.toLowerCase()}#${number}`,
			url: href
		};
		const issue = LINEAR.exec(url.href)?.[1];
		return {
			key: issue ? `linear:issue:${issue.toUpperCase()}` : `url:${url.href.replace(/#$/, "")}`,
			url: href
		};
	}
	/** Where a reference leads, if anywhere. */
	const addressOf = ({ key, url }) => url ?? (/^url:(https?|buzz):/.test(key) ? key.slice(4) : void 0);
	/** Every relation of `task`, as seen from it, those kept on others too. */
	function relationsOf(task, tasks) {
		const found = /* @__PURE__ */ new Map();
		const add = (relation) => found.set(`${relation.kind} ${relation.task}`, relation);
		task.links.forEach(add);
		for (const other of tasks) for (const { kind, task: to } of other.links) if (to === task.id) add({
			kind: FROM_THE_OTHER[kind],
			task: other.id
		});
		return [...found.values()];
	}
	/** What is left to save, on either task, for `task` to lose `relation`. */
	function unlinked(task, relation, tasks) {
		const other = tasks.find(({ id }) => id === relation.task);
		const without = (from, kind, to) => {
			const links = from.links.filter((link) => link.kind !== kind || link.task !== to);
			return links.length < from.links.length ? [{
				task: from,
				links
			}] : [];
		};
		return [...without(task, relation.kind, relation.task), ...other ? without(other, FROM_THE_OTHER[relation.kind], task.id) : []];
	}
	/** The tasks that wait for one that isn't finished or archived. */
	function blockedTasks(tasks, lanes) {
		const unfinished = new Set(tasks.filter((task) => !task.archived && !["done", "canceled"].includes(laneFor(lanes, task).type)).map(({ id }) => id));
		const blocked = /* @__PURE__ */ new Set();
		for (const { id, links } of tasks) for (const { kind, task } of links) {
			if (kind === "blockedBy" && unfinished.has(task)) blocked.add(id);
			if (kind === "blocks" && unfinished.has(id)) blocked.add(task);
		}
		return new Set([...blocked].filter((id) => unfinished.has(id)));
	}

// src/task.ts
/** A task, written in the shape of upstream's proposed task format (NIP-TK,
	* block/buzz#10352) so that it can become one. What that format has no field
	* for is in `ext`, under this plugin's id; notes, which may be longer than
	* `ext` allows, are beside it. */
	const PLUGIN_ID = "sumit-m.buzz-tasks";
	const TASK_VERSION = 1;
	const CONTENT_BYTES = 32768;
	const EXTENSION_BYTES = 8192;
	const KINDS = [
		"task",
		"bug",
		"feature",
		"improvement"
	];
	const PRIORITIES = [
		"urgent",
		"high",
		"medium",
		"low",
		"none"
	];
	const NEW_TASK = {
		title: "",
		notes: "",
		lane: void 0,
		order: "",
		kind: "task",
		priority: "none",
		due: void 0,
		labels: [],
		module: void 0,
		assignees: [],
		thread: void 0,
		doneWhen: "",
		evidence: "",
		waiting: void 0,
		links: [],
		refs: [],
		archived: false
	};
	/** Tasks saved without a place in their lane go last, by number. */
	const unplaced = (number) => `z${(Number(number) || 0).toString(36).padStart(5, "0")}`;
	const text$2 = (value) => typeof value === "string" ? value : "";
	const optional = (value) => text$2(value) || void 0;
	const time = (value) => typeof value === "number" && value > 0 ? value : void 0;
	const list$1 = (value) => Array.isArray(value) ? value : [];
	const oneOf$1 = (values, value, otherwise) => values.includes(value) ? value : otherwise;
	const people = (content) => list$1(content?.people).filter((person) => isObject(person) && typeof person.pubkey === "string");
	const references = (content) => list$1(content?.refs).filter((ref) => isObject(ref) && !!text$2(ref.key));
	const isAssignee = (person) => person.role === "assignee";
	const extensions = (content) => isObject(content?.ext) ? content.ext : {};
	function waitingIn$1(value) {
		if (!isObject(value) || !text$2(value.reason).trim()) return void 0;
		const { by, person, reason } = value;
		return {
			person: optional(person),
			reason: text$2(reason),
			by: text$2(by)
		};
	}
	/** The task in `event`, reading what it can: agents write these by hand. */
	function taskOf(event) {
		const content = contentOf(event);
		const title = text$2(content?.title).trim() || tag(event, "title");
		if (!content || !title) return void 0;
		const own = extensions(content)[PLUGIN_ID];
		const ours = isObject(own) ? own : {};
		const due = text$2(ours.due);
		return {
			id: recordOf(event),
			number: Number.isInteger(ours.number) ? ours.number : void 0,
			title,
			notes: text$2(content.notes),
			status: oneOf$1([
				"open",
				"active",
				"done",
				"canceled"
			], content.status, "open"),
			lane: optional(ours.lane),
			order: text$2(ours.order) || unplaced(ours.number),
			kind: oneOf$1(KINDS, ours.kind, "task"),
			priority: oneOf$1(PRIORITIES, ours.priority, "none"),
			due: /^\d{4}-\d{2}-\d{2}$/.test(due) ? due : void 0,
			labels: list$1(ours.labels).filter((id) => typeof id === "string"),
			module: optional(ours.module),
			assignees: people(content).filter(isAssignee).map(({ pubkey }) => pubkey),
			thread: optional(content.source),
			doneWhen: text$2(ours.doneWhen),
			evidence: text$2(ours.evidence),
			waiting: waitingIn$1(ours.waiting),
			links: list$1(ours.links).flatMap((link) => {
				const kind = RELATIONS.find((name) => isObject(link) && link.kind === name);
				return kind && text$2(link.task) ? [{
					kind,
					task: text$2(link.task)
				}] : [];
			}),
			refs: references(content).map(({ key, title, url }) => ({
				key,
				...text$2(url) ? { url: text$2(url) } : {},
				...text$2(title) ? { title: text$2(title) } : {}
			})),
			archived: ours.archived === true,
			createdBy: text$2(content.createdBy),
			createdAt: time(content.createdAt) ?? event.created_at,
			updatedAt: time(content.updatedAt) ?? event.created_at,
			finishedAt: time(ours.finishedAt),
			newer: Number(content.version) > 1,
			head: event
		};
	}
	/** The tags written from the content; any other tag is kept as it is. */
	const TASK_TAGS = /* @__PURE__ */ new Set([
		"status",
		"parent",
		"channel",
		"p",
		"ref",
		"ext",
		"lane"
	]);
	const bytes = (value) => new TextEncoder().encode(JSON.stringify(value)).length;
	/** `task` as a whole revision, over what `before` held: fields and other
	* plugins' blocks that this version doesn't know stay. */
	function taskSnapshot(task, now, before) {
		const was = before && contentOf(before);
		const title = named(task.title);
		const others = people(was).filter((person) => !isAssignee(person) && !task.assignees.includes(person.pubkey));
		const own = extensions(was)[PLUGIN_ID];
		const block = {
			version: 1,
			...isObject(own) ? own : {},
			number: task.number,
			lane: task.lane,
			order: task.order,
			kind: task.kind,
			priority: task.priority,
			due: task.due,
			labels: task.labels,
			module: task.module,
			doneWhen: task.doneWhen.trim() || void 0,
			evidence: task.evidence.trim() || void 0,
			waiting: task.waiting,
			links: task.links.length ? task.links : void 0,
			archived: task.archived || void 0,
			finishedAt: task.finishedAt
		};
		if (bytes(block) > EXTENSION_BYTES) throw new Error("This task has too much in it. Shorten its fields.");
		const content = {
			...was,
			version: 1,
			title,
			status: task.status,
			source: task.thread,
			people: [...others, ...task.assignees.map((pubkey) => ({
				pubkey,
				role: "assignee"
			}))],
			refs: task.refs.map((ref) => ({
				...references(was).find(({ key }) => key === ref.key),
				...ref
			})),
			notes: task.notes,
			ext: {
				...extensions(was),
				[PLUGIN_ID]: block
			},
			createdBy: task.createdBy,
			createdAt: task.createdAt,
			updatedAt: now
		};
		if (bytes(content) > CONTENT_BYTES) throw new Error("This task is too long to save. Shorten its notes.");
		return {
			title,
			root: task.thread,
			content: JSON.stringify(content),
			tags: [
				["status", task.status],
				...["parent", "channel"].flatMap((name) => text$2(content[name]) ? [[name, text$2(content[name])]] : []),
				...people(content).map(({ pubkey }) => ["p", pubkey]),
				...task.refs.map(({ key }) => ["ref", key]),
				...Object.keys(extensions(content)).map((id) => ["ext", id]),
				...task.lane ? [["lane", task.lane]] : []
			]
		};
	}
	const SETS = [
		"labels",
		"assignees",
		"links",
		"refs"
	];
	/** What tells one of a set from another. */
	const mark = (one) => typeof one === "string" ? one : "key" in one ? one.key : `${one.kind} ${one.task}`;
	const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
	/** `changes` made to `base`, put on `now` when someone saved in between. Two
	* people adding labels both keep theirs; a field both set to something else is
	* a clash, for the person to settle. */
	function rebase(base, changes, now) {
		const next = { ...changes };
		const clashes = [];
		for (const field of Object.keys(changes)) {
			if (same(base[field], now[field]) || same(changes[field], now[field])) continue;
			const set = SETS.find((name) => name === field);
			if (!set) {
				if (field !== "order") clashes.push(field);
				continue;
			}
			const wanted = changes[set] ?? [];
			const marks = (all) => new Set(all.map(mark));
			const [was, mine, theirs] = [
				base[set],
				wanted,
				now[set]
			].map(marks);
			next[set] = [...now[set].filter((one) => mine.has(mark(one)) || !was.has(mark(one))), ...wanted.filter((one) => !was.has(mark(one)) && !theirs.has(mark(one)))];
		}
		return {
			changes: next,
			clashes
		};
	}

// src/board.ts
/** One channel's tasks, kept current while open, and every change to them. */
	const TYPE = {
		task: "buzz-tasks.task",
		lanes: "buzz-tasks.lanes",
		permissions: "buzz-tasks.permissions",
		label: "buzz-tasks.label",
		module: "buzz-tasks.module"
	};
	const SETTINGS = [
		TYPE.lanes,
		TYPE.permissions,
		TYPE.label,
		TYPE.module
	];
	/** Whether channels of that type have tasks. */
	const hasTasks = (channelType) => channelType === "stream" || channelType === "forum";
	const ATTEMPTS = 8;
	/** Derived ids asked for at once; the relay takes at most 256 values. */
	const NUMBERS_AT_ONCE = 200;
	const SAVE_MS = 2e4;
	/** How many seconds to wait for a relay over its limit: loading can take its
	* time, a person who saved can't be left wondering. */
	const READ_WAIT = 90;
	const SAVE_WAIT = 10;
	const RETRY_MS = 1e4;
	/** What the relay takes as the start of a conversation. */
	const CHAT_KINDS = [
		9,
		40002,
		45001,
		45003
	];
	const ARRIVAL_WAITS = [
		150,
		300,
		600,
		1200,
		2400,
		4800
	];
	/** The most the app reads at once. */
	const READ_LIMIT = 500;
	function openBoard(port, now = () => Math.floor(Date.now() / 1e3)) {
		const { channel, viewer } = port;
		const closed = new AbortController();
		const listeners = /* @__PURE__ */ new Set();
		const deadline = () => AbortSignal.any([closed.signal, AbortSignal.timeout(SAVE_MS)]);
		let state = {
			status: "loading",
			partial: false,
			tasks: [],
			lanes: DEFAULT_LANES,
			labels: [],
			modules: [],
			permissions: DEFAULT_PERMISSIONS,
			roster: /* @__PURE__ */ new Map(),
			role: void 0,
			archived: false,
			hasTasks: true
		};
		const set = (change) => {
			if (closed.signal.aborted) return;
			state = {
				...state,
				...change
			};
			for (const listener of [...listeners]) listener();
		};
		const filter = (types, more = {}) => ({
			artifact: "current",
			kinds: [RECORD_KIND],
			"#h": [channel],
			"#type": [...types],
			...more
		});
		async function read(query) {
			for (;;) try {
				return await port.read({ ...query }, deadline());
			} catch (reason) {
				await waitOut(messageOf$2(reason), closed.signal, READ_WAIT, reason);
			}
		}
		const readHeads = (ids) => read({
			artifact: "head",
			kinds: [RECORD_KIND],
			"#h": [channel],
			"#d": ids,
			limit: ids.length
		});
		const readHead = async (id) => (await readHeads([id]))[0];
		async function readRevisions(id) {
			const revisions = [];
			for (;;) {
				const page = await read({
					artifact: "history",
					kinds: [RECORD_KIND],
					"#h": [channel],
					"#d": [id],
					limit: READ_LIMIT,
					offset: revisions.length
				});
				revisions.push(...page);
				if (page.length < READ_LIMIT) return inOrder(revisions);
			}
		}
		let views = [];
		const saved = /* @__PURE__ */ new Map();
		const heads = () => {
			const found = new Map(views.flatMap((view) => view.snapshot().events).map((event) => [recordOf(event), event]));
			for (const [id, { event, after }] of saved) if (after.has(found.get(id)?.id)) {
				if (isDeletion(event)) found.delete(id);
				else found.set(id, event);
			} else saved.delete(id);
			return found;
		};
		const settingId = (type) => derivedId(channel, type, "channel");
		/** A setting as last saved by someone who might, by revision: anyone who can
		* write in the channel can overwrite it on the relay. */
		const trusted = /* @__PURE__ */ new Map();
		const wasAdmin = async (event) => {
			if (isAdmin(state.roster.get(event.pubkey))) return true;
			const changes = await Promise.all([
				read({
					kinds: [CREATED],
					"#h": [channel],
					limit: 1
				}),
				read({
					kinds: MEMBER_CHANGES,
					"#h": [channel],
					"#p": [event.pubkey],
					limit: READ_LIMIT
				}),
				read({
					kinds: OWN_CHANGES,
					"#h": [channel],
					authors: [event.pubkey],
					limit: READ_LIMIT
				})
			]);
			return isAdmin(roleAt(changes.flat(), event.pubkey, event.created_at));
		};
		/** The same for one that isn't in the live set: never saved, or deleted by
		* anyone at all. Asked once each time it goes missing. */
		const missing = /* @__PURE__ */ new Map();
		const lastTrusted = async (newest) => {
			if (trusted.has(newest.id)) return trusted.get(newest.id);
			let found;
			if (!isDeletion(newest) && await wasAdmin(newest)) found = newest;
			else for (const event of (await readRevisions(recordOf(newest))).toReversed()) if (!isDeletion(event) && await wasAdmin(event)) {
				found = event;
				break;
			}
			trusted.set(newest.id, found);
			return found;
		};
		const setting = (id, live) => {
			if (live) {
				missing.delete(id);
				return lastTrusted(live);
			}
			const asked = missing.get(id) ?? readHead(id).then((head) => head && lastTrusted(head));
			missing.set(id, asked);
			asked.catch(() => missing.delete(id));
			return asked;
		};
		const ordered = (tasks) => tasks.sort((a, b) => a.order === b.order ? (a.number ?? 0) - (b.number ?? 0) : a.order < b.order ? -1 : 1);
		const byName = (a, b) => a.name.localeCompare(b.name);
		/** Tasks as last read, and what this device is changing on them, which
		* shows before it is saved. */
		let known = [];
		const pending = /* @__PURE__ */ new Map();
		const shown = () => ordered(known.map((task) => ({
			...task,
			...pending.get(task.id)
		})));
		let running;
		let again = false;
		function refresh() {
			again = true;
			running ??= (async () => {
				try {
					while (again && !closed.signal.aborted) {
						again = false;
						await show();
					}
				} catch (reason) {
					set({
						status: "error",
						error: messageOf$2(reason)
					});
				} finally {
					running = void 0;
				}
			})();
			return running;
		}
		async function show() {
			const sets = views.map((view) => view.snapshot());
			const failed = sets.find(({ status }) => status === "error");
			if (failed) {
				if (/exceeds max_events/.test(failed.error ?? "") && !state.partial) {
					open(true);
					return;
				}
				throw new Error(failed.error ?? "Couldn't load this channel's tasks.");
			}
			if (!sets.length || sets.some(({ status }) => status === "loading")) return;
			const current = heads();
			const [permissionsEvent, lanesEvent] = await Promise.all([TYPE.permissions, TYPE.lanes].map((type) => setting(settingId(type), current.get(settingId(type)))));
			const permissions = (permissionsEvent && permissionsOf(permissionsEvent)) ?? DEFAULT_PERMISSIONS;
			const newestLanes = current.get(settingId(TYPE.lanes));
			const lanes = (permissions.changeLanes === "everyone" && newestLanes ? lanesOf(newestLanes) : lanesEvent && lanesOf(lanesEvent)) ?? DEFAULT_LANES;
			const of = (type, parse) => [...current.values()].filter((event) => tag(event, "type") === type).flatMap((event) => parse(event) ?? []);
			known = of(TYPE.task, taskOf);
			set({
				status: "ready",
				error: void 0,
				permissions,
				lanes,
				tasks: shown(),
				labels: of(TYPE.label, labelOf).sort(byName),
				modules: of(TYPE.module, moduleOf).sort(byName)
			});
		}
		let stopViews = () => {};
		function open(partial) {
			stopViews();
			views = partial ? [port.live(filter(SETTINGS)), port.live(filter([TYPE.task], { "#status": ["open", "active"] }))] : [port.live(filter([TYPE.task, ...SETTINGS]))];
			const stops = views.map((view) => view.subscribe(() => void refresh()));
			stopViews = () => {
				for (const stop of stops) stop();
				for (const view of views) view.dispose();
			};
			state = {
				...state,
				partial
			};
			refresh();
		}
		async function readChannel() {
			const events = await read({
				kinds: [39e3, 39002],
				authors: [port.relay],
				"#d": [channel],
				limit: 2
			});
			const newest = (kind) => events.filter((event) => event.kind === kind && event.pubkey === port.relay).sort((a, b) => b.created_at - a.created_at)[0];
			const roster = rosterOf(newest(39002));
			const about = newest(39e3);
			trusted.clear();
			missing.clear();
			set({
				roster,
				role: roster.get(viewer),
				archived: !!about && tag(about, "archived") === "true",
				hasTasks: hasTasks((about && tag(about, "t")) ?? "stream")
			});
		}
		let retrying;
		async function start() {
			clearTimeout(retrying);
			try {
				await readChannel();
				if (closed.signal.aborted) return;
				if (views.length) await refresh();
				else open(false);
			} catch (reason) {
				set({
					status: "error",
					error: messageOf$2(reason)
				});
				clearTimeout(retrying);
				if (!closed.signal.aborted) retrying = setTimeout(start, RETRY_MS);
			}
		}
		const stopChannel = port.onChannelChange(() => void start());
		start();
		const can = (action) => !state.archived && may(state.role, action, state.permissions);
		const check = (action) => {
			if (state.status !== "ready") throw new Error("Tasks are still loading.");
			if (!can(action)) throw new Error("You can't do that in this channel.");
		};
		/** Saves, and shows it at once. False when someone else saved first. */
		async function save(template) {
			const signal = deadline();
			let outcome = await port.save(template, signal);
			while (outcome.refusal === "busy") {
				await waitOut(outcome.message ?? "", signal, SAVE_WAIT, /* @__PURE__ */ new Error("Too many changes at once. Try again in a few seconds."));
				outcome = await port.save(template, signal);
			}
			const { event, refusal, message } = outcome;
			if (refusal === "conflict") return false;
			if (refusal === "denied") throw new Error("You can't change tasks in this channel.");
			if (refusal === "unsent") throw new Error("Not saved. Check your connection and try again.");
			if (refusal === "unknown" && (await readHead(recordOf(event)))?.id !== event.id) throw new Error("No answer from the server. Check whether it was saved.");
			if (refusal && refusal !== "unknown") throw new Error(message ?? "The server refused this change.");
			const id = recordOf(event);
			const prev = tag(event, "prev");
			const last = saved.get(id);
			const after = last?.event.id === prev ? last?.after : void 0;
			saved.set(id, {
				event,
				after: /* @__PURE__ */ new Set([prev, ...after ?? []])
			});
			refresh();
			return event;
		}
		const current = async (id) => heads().get(id) ?? await readHead(id);
		const lost = () => /* @__PURE__ */ new Error("Others keep changing this. Try again.");
		/** Changes the record `id`, again on each newer version until it's saved.
		* `next` makes the content from what is there now. */
		async function change(id, next) {
			let head = await current(id);
			for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
				const template = next(head);
				if (!template) return head;
				const event = await save(template);
				if (event) return event;
				head = await readHead(id);
			}
			throw lost();
		}
		const placed = (fields) => {
			const lane = laneFor(state.lanes, {
				lane: fields.lane,
				status: "open"
			});
			return {
				lane: lane.id,
				status: STATUS_OF[lane.type]
			};
		};
		const endOf = (lane) => between(state.tasks.filter((task) => laneFor(state.lanes, task).id === lane).at(-1)?.order);
		/** The tasks numbered from `from`, deleted ones too, and the first number
		* after them that none has or had. */
		async function numbered(from) {
			const heads = [];
			for (let start = from;; start += NUMBERS_AT_ONCE) {
				const ids = Array.from({ length: NUMBERS_AT_ONCE }, (_, at) => derivedId(channel, TYPE.task, String(start + at)));
				const found = await readHeads(ids);
				heads.push(...found);
				const taken = new Set(found.map(recordOf));
				const last = ids.findLastIndex((id) => taken.has(id));
				if (last < 199) return {
					heads,
					free: start + last + 1
				};
			}
		}
		async function addTask(fields) {
			check("addTasks");
			const task = {
				...NEW_TASK,
				...fields
			};
			const { lane, status } = placed(task);
			const at = now();
			let number = Math.max(0, ...state.tasks.map((other) => other.number ?? 0)) + 1;
			for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
				const id = derivedId(channel, TYPE.task, String(number));
				const snapshot = taskSnapshot({
					...task,
					number,
					lane,
					status,
					order: task.order || endOf(lane),
					createdBy: viewer,
					createdAt: at,
					finishedAt: status === "done" || status === "canceled" ? at : void 0
				}, at);
				const event = await save(revision({
					channel,
					type: TYPE.task,
					id
				}, void 0, snapshot));
				if (event) return taskOf(event);
				number = (await numbered(number)).free;
			}
			throw lost();
		}
		const queues = /* @__PURE__ */ new Map();
		/** Shows `changes` to `base` at once and saves them after this device's
		* earlier ones to the same task. */
		async function editTask(base, changes) {
			check("editTasks");
			const { id } = base;
			const { lane } = changes;
			const wanted = lane && changes.order === void 0 && lane !== base.lane ? {
				...changes,
				order: endOf(lane)
			} : changes;
			pending.set(id, {
				...pending.get(id),
				...wanted
			});
			set({ tasks: shown() });
			const saving = (queues.get(id) ?? Promise.resolve()).then(() => saveEdit(base, wanted));
			const settled = saving.then(refresh, refresh).then(() => {
				if (queues.get(id) !== settled) return;
				queues.delete(id);
				pending.delete(id);
				set({ tasks: shown() });
			});
			queues.set(id, settled);
			return saving;
		}
		/** Saves `changes` to `base` as it was shown. When someone saved meanwhile,
		* only the changed fields go on top of theirs. */
		async function saveEdit(base, changes) {
			let clash;
			const event = await change(base.id, (head) => {
				const task = head && !isDeletion(head) ? taskOf(head) : void 0;
				if (!task) throw new Error("This task was deleted.");
				if (task.newer) throw new Error("Update Channel Tasks to change this task.");
				const rebased = rebase(base, changes, task);
				if (rebased.clashes.length) {
					clash = {
						status: "clash",
						task,
						fields: rebased.clashes
					};
					return;
				}
				const next = {
					...task,
					...rebased.changes
				};
				const lane = laneFor(state.lanes, next);
				const status = STATUS_OF[lane.type];
				const finished = status === "done" || status === "canceled";
				const at = now();
				return revision({
					channel,
					type: TYPE.task,
					id: base.id
				}, head, taskSnapshot({
					...next,
					lane: lane.id,
					status,
					waiting: finished ? void 0 : next.waiting,
					finishedAt: finished ? status === task.status ? task.finishedAt ?? at : at : void 0
				}, at, head), TASK_TAGS);
			});
			return clash ?? {
				status: "saved",
				task: taskOf(event)
			};
		}
		const remove = (id) => change(id, (head) => head && !isDeletion(head) ? deletion(head) : void 0).then(() => {});
		/** Those that can come back, the last deleted first. */
		async function deletedTasks() {
			check("deleteTasks");
			const deletions = (await numbered(1)).heads.filter(isDeletion);
			const before = /* @__PURE__ */ new Map();
			for (let from = 0; from < deletions.length; from += NUMBERS_AT_ONCE) {
				const ids = deletions.slice(from, from + NUMBERS_AT_ONCE).flatMap((event) => tag(event, "prev") ?? []);
				for (const event of await read({
					ids,
					kinds: [RECORD_KIND],
					"#h": [channel],
					limit: ids.length
				})) before.set(event.id, event);
			}
			return deletions.flatMap((event) => {
				const last = before.get(tag(event, "prev"));
				const task = last && taskOf(last);
				return task ? [{
					task,
					by: event.pubkey,
					at: event.created_at
				}] : [];
			}).sort((a, b) => b.at - a.at);
		}
		async function restoreTask(id) {
			check("deleteTasks");
			const last = (await readRevisions(id)).findLast((event) => !isDeletion(event));
			if (!last) throw new Error("This task is no longer kept.");
			await change(id, (head) => head && isDeletion(head) ? restoration(head, last) : void 0);
		}
		/** Whether a message is in the channel, and not deleted. */
		const hasMessage = async (id) => (await read({
			ids: [id],
			kinds: CHAT_KINDS,
			"#h": [channel],
			limit: 1
		})).length > 0;
		/** Every saved version, oldest first; a deletion has no task. */
		const history = async (id) => (await readRevisions(id)).map((event) => ({
			by: event.pubkey,
			at: event.created_at,
			task: isDeletion(event) ? void 0 : taskOf(event)
		}));
		/** Saves a setting over the newest revision, from the one that counts. */
		async function saveSetting(type, title, next, whoever = false) {
			const id = settingId(type);
			for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
				const head = await readHead(id);
				const counts = head && (whoever && !isDeletion(head) ? head : await lastTrusted(head));
				if (await save(revision({
					channel,
					type,
					id
				}, head, {
					title,
					tags: [],
					content: withFields(counts && contentOf(counts), next(counts))
				}))) return;
			}
			throw lost();
		}
		const lanesIn = (event) => (event && lanesOf(event)) ?? DEFAULT_LANES;
		async function editLanes(edit) {
			check("changeLanes");
			await saveSetting(TYPE.lanes, "Lanes", (event) => changeLanes(lanesIn(event), edit), state.permissions.changeLanes === "everyone");
		}
		async function setPermissions(edit) {
			check("changePermissions");
			if (state.permissions.changeLanes === "everyone" && edit.changeLanes === "admins") await saveSetting(TYPE.lanes, "Lanes", lanesIn, true);
			await saveSetting(TYPE.permissions, "Permissions", (event) => {
				const was = (event && permissionsOf(event)) ?? DEFAULT_PERMISSIONS;
				return Object.fromEntries(ACTIONS.map((action) => [action, edit[action] ?? was[action]]));
			});
		}
		const collection = (type) => type === TYPE.label ? state.labels : state.modules;
		/** Makes a label or module, or finds the one of that name. */
		async function addNamed(type, text, fields) {
			check("editLabels");
			const name = named(text);
			const existing = collection(type).find((other) => sameName(other.name, name));
			if (existing) {
				if ("archived" in existing && existing.archived) await editNamed(type, existing.id, { archived: false });
				return existing.id;
			}
			const key = name.toLowerCase();
			for (let attempt = 0; attempt < ATTEMPTS; attempt++) {
				const id = derivedId(channel, type, attempt ? `${key}\0${attempt}` : key);
				if (await save(revision({
					channel,
					type,
					id
				}, void 0, {
					title: name,
					tags: [],
					content: withFields(void 0, {
						name,
						...fields
					})
				}))) return id;
				const head = await readHead(id);
				if (!head || isDeletion(head)) continue;
				if (sameName(nameOf(head) ?? "", name)) return id;
			}
			throw lost();
		}
		async function editNamed(type, id, fields) {
			check("editLabels");
			const name = fields.name === void 0 ? void 0 : named(fields.name);
			if (name && collection(type).some((other) => other.id !== id && sameName(other.name, name))) throw new Error(`There already is one named ${name}.`);
			await change(id, (head) => {
				if (!head || isDeletion(head)) throw new Error("It was deleted.");
				return revision({
					channel,
					type,
					id
				}, head, {
					title: name ?? tag(head, "title") ?? "",
					tags: [],
					content: withFields(contentOf(head), {
						...fields,
						...name ? { name } : {}
					})
				});
			});
		}
		return {
			snapshot: () => state,
			subscribe(listener) {
				listeners.add(listener);
				return () => void listeners.delete(listener);
			},
			close() {
				closed.abort();
				clearTimeout(retrying);
				stopViews();
				stopChannel();
				listeners.clear();
			},
			/** Reads everything again after an error. */
			retry: start,
			can,
			addTask,
			editTask,
			deleteTask: async (id) => {
				check("deleteTasks");
				await remove(id);
			},
			deletedTasks,
			restoreTask,
			hasMessage,
			/** Resolves once the relay has a message just sent: only then can a task
			* name it as its chat. False when it doesn't arrive. */
			async messageArrives(id) {
				for (const wait of ARRIVAL_WAITS) {
					await new Promise((done) => setTimeout(done, wait));
					if (await hasMessage(id)) return true;
				}
				return false;
			},
			history,
			editLanes,
			setPermissions,
			addLabel: (name) => addNamed(TYPE.label, name, { color: nextColor(state.labels) }),
			addModule: (name) => addNamed(TYPE.module, name, {}),
			editLabel: (id, fields) => editNamed(TYPE.label, id, fields),
			editModule: (id, fields) => editNamed(TYPE.module, id, fields),
			/** Tasks keep a deleted label or module's id, and show nothing for it. */
			deleteLabel: async (id) => {
				check("deleteLabels");
				await remove(id);
			},
			deleteModule: async (id) => {
				check("deleteLabels");
				await remove(id);
			}
		};
	}
	/** Waits as long as a relay over its limit, or the app pausing for it, asks
	* for; throws `otherwise` when that isn't what `message` says, when it is over
	* `most` seconds, or when `signal` ends first. */
	async function waitOut(message, signal, most, otherwise) {
		const asked = /retry in (\d+)s/.exec(message)?.[1];
		if (!asked && !/rate-limited/.test(message)) throw otherwise;
		const seconds = Number(asked ?? 2);
		if (seconds > most) throw otherwise;
		const until = (seconds + Math.random()) * 1e3;
		await new Promise((done) => {
			const timer = setTimeout(done, until);
			signal.addEventListener("abort", () => {
				clearTimeout(timer);
				done();
			});
		});
		if (signal.aborted) throw otherwise;
	}
	const messageOf$2 = (reason) => reason instanceof Error ? reason.message : String(reason);

// src/host.ts
	const ANSWER_MS = 8e3;
	/** The relay's own words for a refusal; without any, it may have been saved. */
	function refusalOf(reason) {
		if (/^conflict:/.test(reason)) return "conflict";
		if (/^rate-limited:|retry in \d+s/.test(reason)) return "busy";
		if (/^(restricted|forbidden|auth-required|blocked):/.test(reason)) return "denied";
		if (/^invalid:/.test(reason)) return "invalid";
		return "unknown";
	}
	const reasonOf = (error) => {
		if (!(error instanceof Error)) return String(error);
		const { reason } = error;
		return typeof reason === "string" ? reason : error.message;
	};
	function portOf(session, channel) {
		const { artifacts, relayAuthor: relay, viewer } = session;
		const { configArtifactWriter: writer, snapshotRead } = session;
		if (!viewer || !relay || !snapshotRead || !writer) throw new Error("Tasks aren't available in this community.");
		return {
			channel,
			viewer,
			relay,
			live(filter) {
				const view = artifacts.sync(filter);
				return {
					subscribe: view.subscribe,
					dispose: view.dispose,
					snapshot() {
						const { status, events, error } = view.snapshot();
						if (status === "loading") return {
							status,
							events
						};
						if (status === "live" || status === "stale") return {
							status: "live",
							events
						};
						return {
							status: "error",
							events,
							error: status === "unsupported" ? "This server doesn't support tasks." : error
						};
					}
				};
			},
			read: (filter, signal) => snapshotRead([filter], { signal }),
			async save(template, signal) {
				const event = await writer.sign({
					...template,
					created_at: Math.floor(Date.now() / 1e3)
				}, signal);
				for (let attempt = 0;; attempt++) try {
					await writer.publish(event, AbortSignal.any([signal, AbortSignal.timeout(ANSWER_MS)]));
					return { event };
				} catch (error) {
					const message = reasonOf(error);
					if (/^duplicate:/.test(message)) return { event };
					const refused = refusalOf(message);
					const refusal = refused === "unknown" && writer.isNotSent?.(error) ? "unsent" : refused;
					if (refusal !== "unknown" || attempt || signal.aborted) return {
						event,
						refusal,
						message
					};
				}
			},
			onChannelChange: (listener) => artifacts.follow([channel], (events) => {
				if (events.some(({ kind }) => kind === 39e3 || kind === 39002)) listener();
			}, listener)
		};
	}

// src/boards.ts
/** One open board a channel, shared by its tab and the cards in chats, and
	* which task each channel's tab shows. */
	/** Kept this long after its last use, as chats scroll and tabs switch. */
	const LINGER_MS = 3e4;
	function createBoards() {
		const held = /* @__PURE__ */ new Map();
		const drop = (channel) => {
			const entry = held.get(channel);
			clearTimeout(entry?.closing);
			entry?.board.close();
			held.delete(channel);
		};
		const opened = /* @__PURE__ */ new Map();
		const listeners = /* @__PURE__ */ new Set();
		return {
			/** Throws where the session can't keep tasks. */
			use(session, channel) {
				if (held.get(channel)?.session !== session) drop(channel);
				let entry = held.get(channel);
				if (!entry) {
					entry = {
						board: openBoard(portOf(session, channel)),
						session,
						uses: 0
					};
					held.set(channel, entry);
				}
				const using = entry;
				using.uses++;
				clearTimeout(using.closing);
				return {
					board: using.board,
					done() {
						if (--using.uses || held.get(channel) !== using) return;
						using.closing = setTimeout(() => drop(channel), LINGER_MS);
					}
				};
			},
			close() {
				for (const channel of [...held.keys()]) drop(channel);
				listeners.clear();
			},
			openTask: (channel) => opened.get(channel),
			show({ channel, task }) {
				if (task) opened.set(channel, task);
				else opened.delete(channel);
				for (const listener of [...listeners]) listener();
			},
			subscribe(listener) {
				listeners.add(listener);
				return () => void listeners.delete(listener);
			}
		};
	}

// src/links.ts
/** Addresses of a channel's tasks, and the message that tells someone about
	* one. */
	const PAGE$1 = "tasks";
	const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
	function linkTo({ channel, task }) {
		const place = `buzz://plugin?id=${PLUGIN_ID}&page=${PAGE$1}&route.channel=${channel}`;
		return task ? `${place}&route.task=${task}` : place;
	}
	/** What the app opens a channel's tab by: one tab a channel, whichever task a
	* link was to. */
	const tabOf = (channel) => `${PLUGIN_ID}:${channel}`;
	function channelOfTab(target) {
		const channel = target.slice(PLUGIN_ID.length + 1);
		return target === tabOf(channel) && UUID.test(channel) ? channel : void 0;
	}
	function placeOf(params) {
		if (typeof params !== "object" || !params) return void 0;
		const { channel, task } = params;
		if (typeof channel !== "string" || !UUID.test(channel)) return void 0;
		if (task === void 0) return { channel };
		return typeof task === "string" && UUID.test(task) ? {
			channel,
			task
		} : void 0;
	}
	function placeIn(link) {
		if (!URL.canParse(link)) return void 0;
		const { protocol, host, searchParams } = new URL(link);
		if (protocol !== "buzz:" || host !== "plugin") return void 0;
		if (searchParams.get("id") !== "sumit-m.buzz-tasks") return void 0;
		return placeOf({
			channel: searchParams.get("route.channel"),
			task: searchParams.get("route.task") ?? void 0
		});
	}
	function taskIn(link) {
		const place = placeIn(link);
		return place?.task ? {
			channel: place.channel,
			task: place.task
		} : void 0;
	}
	const ABOUT = /^(?:@(.+) I assigned you )?#\d+: .*\n(\S+)$/;
	/** Starts a task's chat: it says which task without the plugin too. */
	const chatMessage = (task, channel) => `#${task.number}: ${task.title}\n${linkTo({
		channel,
		task: task.id
	})}`;
	/** Reads well without the plugin, and to an agent. */
	const assignedMessage = (names, task, channel) => `${names.map((name) => `@${name}`).join(" ")} I assigned you ${chatMessage(task, channel)}`;
	/** Asks whom a task waits for. */
	const waitingMessage = (name, reason, { id, number }, channel) => `@${name} #${number} is waiting for you: ${reason}\n${linkTo({
		channel,
		task: id
	})}`;
	/** Tells whoever asked that the task can go on. */
	const waitedMessage = (name, reason, { id, number }, channel) => `@${name} #${number} isn't waiting any more, so it can go on. It waited for: ${reason}\n${linkTo({
		channel,
		task: id
	})}`;
	/** The task a message is about, when it is nothing but its link, starts its
	* chat or tells people they were assigned it; `told` are their names. */
	function messageTask(content) {
		const text = content.trim();
		const about = ABOUT.exec(text);
		const task = taskIn(about?.[2] ?? text.replace(/^<(\S+)>$/, "$1"));
		return task && {
			task,
			told: about?.[1]?.split(" @") ?? []
		};
	}

// src/dates.ts
/** Days as `YYYY-MM-DD` where the viewer is, with no time or zone. */
	const pad = (value) => String(value).padStart(2, "0");
	const dayOf = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
	function dateOf(day, days = 0) {
		const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
		return new Date(year, month - 1, date + days);
	}
	const addDays = (day, days) => dayOf(dateOf(day, days));
	/** The first of the month that many away. */
	const addMonths = (day, months) => {
		const date = dateOf(day);
		return dayOf(new Date(date.getFullYear(), date.getMonth() + months, 1));
	};
	/** The weeks that `day`'s month is in, whole, from a Sunday. */
	function monthDays(day) {
		const first = addMonths(day, 0);
		const start = addDays(first, -dateOf(first).getDay());
		const past = addMonths(day, 1);
		const days = [];
		for (let at = start; at < past || days.length % 7; at = addDays(at, 1)) days.push(at);
		return days;
	}
	const WEEKDAYS = monthDays("2026-02-01").slice(0, 7).map((day) => dateOf(day).toLocaleDateString(void 0, { weekday: "short" }));
	const monthLabel = (day) => dateOf(day).toLocaleDateString(void 0, {
		month: "long",
		year: "numeric"
	});
	const longDay = (day) => dateOf(day).toLocaleDateString(void 0, { dateStyle: "full" });
	function dayLabel(day, today) {
		if (day === today) return "Today";
		if (day === addDays(today, 1)) return "Tomorrow";
		if (day === addDays(today, -1)) return "Yesterday";
		return dateOf(day).toLocaleDateString(void 0, {
			day: "numeric",
			month: "short",
			...day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }
		});
	}

// src/agent.ts
/** Connects an agent to a channel's board, as itself: it sees and may do what
	* its own role in the channel allows, never what its owner's does. */
	/** Records asked for at once. An agent's answer may be 8 MB and a record is
	* at most some 35 KB; without a limit the relay stops at 100 unasked. */
	const PAGE = 200;
	/** As many as the relay keeps live for the app, and its words for more, which
	* make the board leave finished tasks out. */
	const MOST = 4096;
	const TOO_MANY = "error: sync set exceeds max_events";
	const CALL_MS = 6e4;
	const MESSAGE = 9;
	const PROFILE = 0;
	const messageOf$1 = (error) => error instanceof Error ? error.message : String(error);
	/** Buzz puts words of its own before the relay's reason. */
	const REASON = /\b(conflict|duplicate|rate-limited|restricted|forbidden|auth-required|blocked|invalid):.*/s;
	const UNCONFIRMED = /event ([0-9a-f]{64}) unconfirmed/;
	function agentPort(client, relay, channel, signal) {
		const read = (filter, until = signal) => client.query([filter], { signal: until });
		async function readAll(filter) {
			const all = /* @__PURE__ */ new Map();
			for (let offset = 0;; offset += PAGE) {
				const page = await read({
					...filter,
					limit: PAGE,
					offset
				});
				for (const event of page) all.set(event.id, event);
				if (page.length < PAGE) return [...all.values()];
				if (all.size >= MOST) throw new Error(TOO_MANY);
			}
		}
		return {
			channel,
			viewer: client.pubkey,
			relay,
			read,
			/** Read once: a call is over before anything there matters again. */
			live(filter) {
				let set = {
					status: "loading",
					events: []
				};
				const listeners = /* @__PURE__ */ new Set();
				const show = (next) => {
					set = next;
					for (const listener of listeners) listener();
				};
				readAll(filter).then((events) => show({
					status: "live",
					events
				}), (error) => show({
					status: "error",
					events: [],
					error: messageOf$1(error)
				}));
				return {
					snapshot: () => set,
					subscribe(listener) {
						listeners.add(listener);
						return () => void listeners.delete(listener);
					},
					dispose: () => listeners.clear()
				};
			},
			async save(template) {
				signal.throwIfAborted();
				try {
					return { event: await client.publish(template) };
				} catch (error) {
					const said = messageOf$1(error);
					const message = REASON.exec(said)?.[0] ?? said;
					const id = UNCONFIRMED.exec(said)?.[1];
					const event = {
						...template,
						id: id ?? "",
						pubkey: client.pubkey,
						created_at: Math.floor(Date.now() / 1e3)
					};
					const refusal = id ? "unknown" : refusalOf(message);
					return {
						event,
						message,
						refusal: refusal === "unknown" && !id ? "invalid" : refusal
					};
				}
			},
			onChannelChange: () => () => {}
		};
	}
	function nameIn(profile) {
		try {
			const content = JSON.parse(profile.content);
			if (!isObject(content)) return void 0;
			return [content.display_name, content.name].map((name) => typeof name === "string" ? name.trim() : "").find(Boolean);
		} catch {
			return;
		}
	}
	/** Runs `work` at the channel's board, loaded for it and closed after. */
	async function atBoard(client, channel, read, work) {
		const relay = client.relayAuthor ?? await client.relayAuthorLookup?.();
		if (!relay) throw new Error("Tasks aren't available in this community.");
		const signal = AbortSignal.any([AbortSignal.timeout(CALL_MS), ...client.signal ? [client.signal] : []]);
		signal.throwIfAborted();
		const board = openBoard(agentPort(client, relay, channel, signal));
		signal.addEventListener("abort", board.close);
		try {
			await new Promise((ready, fail) => {
				const look = () => {
					const { error, status } = board.snapshot();
					if (status === "ready") ready();
					if (status === "error") fail(new Error(error ?? "Couldn't load this channel's tasks."));
				};
				signal.addEventListener("abort", () => fail(signal.reason));
				board.subscribe(look);
				look();
			});
			const { hasTasks, roster } = board.snapshot();
			if (!roster.size) throw new Error("There is no such channel, or you can't see it.");
			if (!hasTasks) throw new Error("Direct messages have no tasks. Give a channel.");
			return await work({
				board,
				channel,
				viewer: client.pubkey,
				today: dayOf(/* @__PURE__ */ new Date()),
				read,
				async names(pubkeys) {
					const authors = [...new Set(pubkeys)];
					const names = /* @__PURE__ */ new Map();
					for (let from = 0; from < authors.length; from += PAGE) {
						const some = authors.slice(from, from + PAGE);
						const profiles = await client.query([{
							kinds: [PROFILE],
							authors: some,
							limit: some.length
						}], { signal });
						for (const profile of profiles) {
							const name = nameIn(profile);
							if (name) names.set(profile.pubkey, name);
						}
					}
					return names;
				},
				async post(content, to) {
					signal.throwIfAborted();
					const { id } = await client.publish({
						kind: MESSAGE,
						content,
						tags: [
							["h", channel],
							...to ? [[
								"e",
								to.root,
								"",
								"reply"
							]] : [],
							...(to?.mentions ?? []).map((pubkey) => ["p", pubkey])
						]
					});
					return id;
				}
			});
		} finally {
			signal.removeEventListener("abort", board.close);
			board.close();
		}
	}

// src/chat.ts
/** Posts the task in the channel and makes the thread below it its chat,
	* unless someone started one meanwhile. */
	async function newChat(board, channel, task, post) {
		const thread = await post(chatMessage(task, channel));
		if (!await board.messageArrives(thread)) throw new Error("The message couldn't be sent.");
		if (board.can("editTasks")) await board.editTask(task, { thread });
		return thread;
	}
	/** The task's chat, started when it has none, or one that was deleted. */
	async function chatOf(board, channel, task, post) {
		const { thread } = task;
		return thread && await board.hasMessage(thread) ? thread : newChat(board, channel, task, post);
	}
	/** Tells people something in the task's chat, and gives the message's id. An
	* agent answers where it was told, so never in the channel. */
	async function tell$1(board, channel, task, people, message, post) {
		return post(message, {
			root: await chatOf(board, channel, task, post),
			mentions: people.map(({ pubkey }) => pubkey)
		});
	}
	/** Tells people that the task is theirs. */
	const tellAssigned = (board, channel, task, people, post) => tell$1(board, channel, task, people, assignedMessage(people.map(({ handle }) => handle), task, channel), post);
	/** Whom a change to what a task waits for concerns, other than `viewer` who
	* made it: the one it waits for now, or, once that is over, whoever asked. */
	function concerned(before, after, viewer) {
		const who = after ? after.person : before?.by;
		const known = !!after && after.person === before?.person && after.reason === before?.reason;
		return who && who !== viewer && !known ? who : void 0;
	}
	function tellWaiting(board, channel, task, before, who, post) {
		const { waiting } = task;
		const message = waiting ? waitingMessage(who.handle, waiting.reason, task, channel) : waitedMessage(who.handle, before?.reason ?? "", task, channel);
		return tell$1(board, channel, task, [who], message, post);
	}

// src/overview.ts
/** A channel's tasks in numbers. Archived tasks count nowhere, and canceled
	* ones neither as open nor as done. */
	const DUES = [
		"overdue",
		"today",
		"week",
		"none"
	];
	/** Whether an unfinished task with that due day is due then; a week is today
	* and the seven days after it. */
	function isDue(day, due, today) {
		switch (due) {
			case "overdue": return !!day && day < today;
			case "today": return day === today;
			case "week": return !!day && day >= today && day <= addDays(today, 7);
			case "none": return !day;
		}
	}
	const NO_LOAD = {
		open: 0,
		doing: 0,
		overdue: 0
	};
	function overviewOf(tasks, lanes, today) {
		const counted = tasks.filter(({ archived }) => !archived).map((task) => ({
			task,
			type: laneFor(lanes, task).type
		})).filter(({ type }) => type !== "canceled");
		const open = counted.filter(({ type }) => type !== "done");
		const loads = /* @__PURE__ */ new Map();
		for (const { task, type } of open) for (const who of task.assignees.length ? task.assignees : [""]) {
			const load = loads.get(who) ?? NO_LOAD;
			loads.set(who, {
				open: load.open + 1,
				doing: load.doing + Number(type === "doing"),
				overdue: load.overdue + Number(isDue(task.due, "overdue", today))
			});
		}
		const dueIn = (due) => open.map(({ task }) => task).filter((task) => isDue(task.due, due, today));
		const overdue = dueIn("overdue");
		return {
			count: (wanted) => counted.filter(({ type }) => type === wanted).length,
			open: open.length,
			overdue: overdue.length,
			waiting: open.map(({ task }) => task).filter(({ waiting }) => waiting),
			dueSoon: [...overdue, ...dueIn("week")].sort((a, b) => (a.due ?? "").localeCompare(b.due ?? "")),
			finished: counted.filter(({ type }) => type === "done").map(({ task }) => task).sort((a, b) => (b.finishedAt ?? b.updatedAt) - (a.finishedAt ?? a.updatedAt)),
			loads,
			progress: (has) => {
				const mine = counted.filter(({ task }) => has(task));
				return {
					done: mine.filter(({ type }) => type === "done").length,
					total: mine.length
				};
			}
		};
	}
	/** Never 100% while something is left. */
	const percentOf = ({ done, total }) => total ? Math.floor(done * 100 / total) : 0;

// src/filters.ts
/** Which tasks show, and where a dropped one goes. */
	const NO_FILTERS = {
		assignees: [],
		kinds: [],
		priorities: [],
		labels: [],
		modules: [],
		dues: []
	};
	const isFiltered = (filters) => Object.values(filters).some((chosen) => chosen.length > 0);
	const toggled = (values, value) => values.includes(value) ? values.filter((other) => other !== value) : [...values, value];
	/** Whether its number, title or notes have every word. */
	function isFound(task, search) {
		const words = search.toLowerCase().split(/\s+/).filter(Boolean);
		const text = `#${task.number} ${task.title} ${task.notes}`.toLowerCase();
		return words.every((word) => text.includes(word));
	}
	/** Within one filter any choice will do; every filter has to agree. What is
	* finished is due no more. */
	function matches(task, filters, search, { finished, today }) {
		const any = (chosen, has) => !chosen.length || chosen.some(has);
		return isFound(task, search) && any(filters.assignees, (who) => who ? task.assignees.includes(who) : !task.assignees.length) && any(filters.kinds, (kind) => task.kind === kind) && any(filters.priorities, (priority) => task.priority === priority) && any(filters.labels, (id) => task.labels.includes(id)) && any(filters.modules, (id) => task.module === id) && any(filters.dues, (due) => (!finished || due === "none") && isDue(task.due, due, today));
	}
	/** The order for a task dropped at `slot` among the `shown` tasks of a lane,
	* next to the one it was dropped on whatever filters hide from `all`. Both
	* without the dropped task. */
	function orderAt(slot, shown, all) {
		const next = shown[slot];
		if (next) return between(all[all.indexOf(next) - 1]?.order, next.order);
		const last = shown.at(-1) ?? all.at(-1);
		return between(last?.order, last && all[all.indexOf(last) + 1]?.order);
	}

// src/commands.ts
/** Fields `edit` can empty, as agents name them. */
	const EMPTIED = {
		notes: { notes: "" },
		due: { due: void 0 },
		labels: { labels: [] },
		module: { module: void 0 },
		assigned_to: { assignees: [] },
		done_when: { doneWhen: "" },
		waiting_reason: { waiting: void 0 },
		waiting_for: { waiting: void 0 }
	};
	const LISTED$1 = 100;
	const NAMED = 40;
	const SAME = .8;
	const ALIKE = .5;
	/** Some models fill in every field they are offered, so a blank one counts as
	* left out: `clear` is what empties a field. */
	function text$1(args, name) {
		const value = args[name];
		return typeof value === "string" || typeof value === "number" ? String(value).trim() || void 0 : void 0;
	}
	function texts$1(args, name) {
		const value = args[name];
		const all = (Array.isArray(value) ? value : [value]).flatMap((one) => text$1({ one }, "one") ?? []);
		return all.length ? all : void 0;
	}
	function required(args, name, what) {
		const value = text$1(args, name);
		if (!value) throw new Error(`Give ${name}: ${what}`);
		return value;
	}
	const listed = (names) => names.length > NAMED ? `${names.slice(0, NAMED).join(", ")} and ${names.length - NAMED} more` : names.join(", ") || "none";
	const none = (what, wanted, names) => /* @__PURE__ */ new Error(`No ${what} "${wanted}". There are: ${listed(names)}.`);
	function oneOf(what, all, wanted) {
		const found = all.find((one) => sameName(one, wanted));
		if (!found) throw none(what, wanted, all);
		return found;
	}
	function byName(what, all, wanted) {
		const found = all.find(({ name }) => sameName(name, wanted));
		if (!found) throw none(what, wanted, all.map(({ name }) => name));
		return found;
	}
	function dayIn(value) {
		const day = /* @__PURE__ */ new Date(`${value}T00:00:00Z`);
		if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || Number.isNaN(day.getTime()) || !day.toISOString().startsWith(value)) throw new Error(`"${value}" isn't a day. Write it as 2026-12-31.`);
		return value;
	}
	const DOING = {
		addTasks: "add tasks",
		editTasks: "change tasks",
		deleteTasks: "delete tasks"
	};
	function allow({ board }, action) {
		if (board.can(action)) return;
		const { archived, role } = board.snapshot();
		if (archived) throw new Error("This channel is archived.");
		if (!role) throw new Error("You aren't a member of this channel.");
		throw new Error(`Only this channel's owner and admins can ${DOING[action]}.${role === "guest" ? " You are a guest here." : ""}`);
	}
	function taskNamed({ board, channel }, wanted) {
		const { partial, tasks } = board.snapshot();
		const link = taskIn(wanted);
		if (link && link.channel !== channel) throw new Error("That task is in another channel.");
		const number = Number(wanted.replace(/^#/, ""));
		const task = tasks.find((one) => link ? one.id === link.task : one.number === number);
		if (!task) throw new Error(`No task ${link ? "at that link" : `#${wanted.replace(/^#/, "")}`}.${partial ? " It may be finished: this channel has too many tasks to look those up." : ""}`);
		return task;
	}
	const taskGiven = (desk, args) => taskNamed(desk, required(args, "task", "its number or link."));
	async function membersNamed({ board, names, viewer }, wanted) {
		if (wanted.every((name) => sameName(name, "me"))) return [viewer];
		const members = [...board.snapshot().roster].filter(([, role]) => role !== "writer").map(([pubkey]) => pubkey);
		const known = await names(members);
		const found = wanted.map((one) => {
			const name = one.replace(/^@/, "");
			if (sameName(name, "me")) return viewer;
			if (members.includes(name.toLowerCase())) return name.toLowerCase();
			const same = members.filter((member) => sameName(known.get(member) ?? "", name));
			if (same.length > 1) throw new Error(`${same.length} members are named "${name}". Give the public key: ${same.join(" or ")}.`);
			const [member] = same;
			if (!member) throw none("member", name, members.map((pubkey) => known.get(pubkey) ?? pubkey));
			return member;
		});
		return [...new Set(found)];
	}
	const REASON_LENGTH = 200;
	async function waitingIn(desk, args) {
		const who = text$1(args, "waiting_for");
		const reason = text$1(args, "waiting_reason");
		if (!reason) {
			if (who) throw new Error("Give waiting_reason: one line on what is needed.");
			return;
		}
		if (reason.length > REASON_LENGTH) throw new Error(`Keep waiting_reason to ${REASON_LENGTH} characters. The rest can go in the task's chat.`);
		const [person] = who ? await membersNamed(desk, [who]) : [];
		return {
			person,
			reason: named(reason),
			by: desk.viewer
		};
	}
	/** The fields given, by their names in the channel. */
	async function fieldsIn(desk, args, was) {
		const { labels, lanes, modules } = desk.board.snapshot();
		const cleared = (texts$1(args, "clear") ?? []).map((name) => oneOf("field to clear", Object.keys(EMPTIED), name.replaceAll("-", "_")));
		const title = text$1(args, "title");
		const notes = text$1(args, "notes");
		const laneName = text$1(args, "lane");
		const lane = laneName && byName("lane", lanes.lanes, laneName);
		if (lane && lane.type === "done") throw new Error("To mark it done, use channel_tasks_finish.");
		const kind = text$1(args, "type");
		const priority = text$1(args, "priority");
		const due = text$1(args, "due");
		const labelNames = texts$1(args, "labels");
		const module = text$1(args, "module");
		const assigned = texts$1(args, "assigned_to");
		const doneWhen = text$1(args, "done_when");
		const waiting = await waitingIn(desk, args);
		const links = texts$1(args, "blocked_by")?.map((task) => ({
			kind: "blockedBy",
			task: taskNamed(desk, task).id
		}));
		if (links?.some(({ task }) => task === was.id)) throw new Error("A task can't wait for itself.");
		const refs = texts$1(args, "links")?.map((address) => {
			const ref = refOf(address);
			if (!ref) throw new Error(`"${address}" isn't a web address.`);
			return ref;
		});
		return {
			...Object.assign({}, ...cleared.map((name) => EMPTIED[name])),
			...title && { title: named(title) },
			...notes && { notes },
			...lane && { lane: lane.id },
			...kind && { kind: oneOf("type", KINDS, kind) },
			...priority && { priority: oneOf("priority", PRIORITIES, priority) },
			...due && { due: dayIn(due) },
			...labelNames && { labels: labelNames.map((name) => byName("label", labels, name).id) },
			...module && { module: byName("module", modules.filter(({ archived }) => !archived), module).id },
			...assigned && { assignees: await membersNamed(desk, assigned) },
			...doneWhen && { doneWhen },
			...waiting && { waiting },
			...links && { links: [...was.links, ...links.filter(({ task }) => !was.links.some((link) => link.kind === "blockedBy" && link.task === task))] },
			...refs && { refs: [...was.refs, ...refs.filter(({ key }) => !was.refs.some((ref) => ref.key === key))] },
			...typeof args.archived === "boolean" && { archived: args.archived }
		};
	}
	const calling = ({ viewer }, names) => (pubkey) => pubkey === viewer ? "you" : names.get(pubkey) ?? pubkey.slice(0, 8);
	const waitsFor = ({ person, reason }, name) => `waiting for ${person ? `${name(person)}: ` : ""}${reason}`;
	/** One task on one line. */
	function lineOf({ board, today }, task, person) {
		const { lanes, tasks } = board.snapshot();
		const lane = laneFor(lanes, task);
		const about = [
			task.kind === "task" ? "" : task.kind,
			task.priority === "none" ? "" : task.priority,
			task.due ? `due ${task.due}` : "",
			task.due && task.due < today && isUnfinished(lane) ? "overdue" : "",
			blockedTasks(tasks, lanes).has(task.id) ? "blocked" : "",
			task.waiting ? person ? waitsFor(task.waiting, person) : "waiting" : "",
			task.archived ? "archived" : ""
		].filter(Boolean);
		const title = task.title.replace(/\s+/g, " ");
		return [
			`#${task.number ?? "?"} [${lane.name}] ${title}`,
			about.length ? ` (${about.join(", ")})` : "",
			person && task.assignees.length ? ` - ${task.assignees.map(person).join(", ")}` : ""
		].join("");
	}
	const list = async (desk, args) => {
		const { board, channel, today } = desk;
		const { labels, lanes, modules, partial, tasks } = board.snapshot();
		const laneName = text$1(args, "lane");
		const lane = laneName && byName("lane", lanes.lanes, laneName);
		const type = text$1(args, "type");
		const priority = text$1(args, "priority");
		const label = text$1(args, "label");
		const module = text$1(args, "module");
		const due = text$1(args, "due");
		const who = text$1(args, "assigned_to");
		const archived = args.archived === true;
		const finished = args.finished === true || archived;
		const filters = {
			...NO_FILTERS,
			kinds: type ? [oneOf("type", KINDS, type)] : [],
			priorities: priority ? [oneOf("priority", PRIORITIES, priority)] : [],
			labels: label ? [byName("label", labels, label).id] : [],
			modules: module ? [byName("module", modules, module).id] : [],
			dues: due ? [oneOf("due filter", DUES, due)] : [],
			assignees: !who ? [] : sameName(who, "nobody") ? [""] : await membersNamed(desk, [who])
		};
		const place = (task) => lanes.lanes.indexOf(laneFor(lanes, task));
		const found = tasks.filter((task) => {
			const its = laneFor(lanes, task);
			const over = !isUnfinished(its);
			return task.archived === archived && (lane ? its === lane : finished || !over) && matches(task, filters, text$1(args, "search") ?? "", {
				finished: over,
				today
			});
		}).sort((a, b) => place(a) - place(b));
		const shown = found.slice(0, LISTED$1);
		const person = calling(desk, await desk.names(shown.flatMap(({ assignees, waiting }) => [...assignees, ...waiting?.person ? [waiting.person] : []])));
		return [
			shown.map((task) => lineOf(desk, task, person)).join("\n") || "No tasks like that.",
			found.length > LISTED$1 ? `And ${found.length - LISTED$1} more: filter to see them.` : "",
			partial && (finished || lane && !isUnfinished(lane)) ? "This channel has too many tasks to list the finished ones." : "",
			`Lanes: ${lanes.lanes.map(({ name }) => name).join(", ")}`,
			`Board: ${linkTo({ channel })}`
		].filter(Boolean).join("\n\n");
	};
	const RELATED$1 = {
		blockedBy: "Blocked by",
		blocks: "Blocks",
		relates: "Related to"
	};
	const dayAt = (seconds) => (/* @__PURE__ */ new Date(seconds * 1e3)).toISOString().slice(0, 10);
	const show = async (desk, args) => {
		const { board, channel, read } = desk;
		const { labels, modules, tasks } = board.snapshot();
		const task = taskGiven(desk, args);
		read.set(task.id, task);
		const { waiting } = task;
		const person = calling(desk, await desk.names([
			...task.assignees,
			task.createdBy,
			...(waiting ? [waiting.by, waiting.person ?? ""] : []).filter(Boolean)
		]));
		const nameOf = (id, all) => all.find((one) => one.id === id)?.name;
		const relations = relationsOf(task, tasks);
		const lines = [
			["Assigned to", task.assignees.map(person).join(", ") || "nobody"],
			["Waiting for", waiting && `${waiting.person ? `${person(waiting.person)}: ` : ""}${waiting.reason} (asked by ${person(waiting.by)})`],
			["Done when", task.doneWhen],
			["Why it's done", task.evidence],
			["Labels", task.labels.flatMap((id) => nameOf(id, labels) ?? []).join()],
			["Module", task.module && nameOf(task.module, modules)],
			...RELATIONS.map((kind) => [RELATED$1[kind], relations.flatMap((relation) => {
				const other = relation.kind === kind && tasks.find(({ id }) => id === relation.task);
				return other ? [lineOf(desk, other)] : [];
			}).join("; ")]),
			["Links", task.refs.flatMap((ref) => {
				const address = addressOf(ref);
				return address ? [ref.title ? `${ref.title} ${address}` : address] : [];
			}).join(", ")],
			["Chat", task.thread && `thread ${task.thread} in channel ${channel}`],
			["Added", `by ${person(task.createdBy)} on ${dayAt(task.createdAt)}`],
			["Link", linkTo({
				channel,
				task: task.id
			})],
			["Notes", task.notes && `\n${task.notes}`]
		];
		return [lineOf(desk, task), ...lines.flatMap(([name, value]) => value ? [`${name}: ${value}`] : [])].join("\n");
	};
	/** How much of their words two titles share, from 0 to 1. */
	function likeness(a, b) {
		const [mine, theirs] = [a, b].map((title) => new Set(title.toLowerCase().match(/[\p{L}\p{N}]+/gu)));
		const shared = [...mine].filter((word) => theirs.has(word)).length;
		return shared / (mine.size + theirs.size - shared || 1);
	}
	function refuseTwin(desk, title, confirmed) {
		const { lanes, tasks } = desk.board.snapshot();
		const [twin] = tasks.filter((task) => !task.archived && isUnfinished(laneFor(lanes, task))).map((task) => ({
			task,
			like: likeness(task.title, title)
		})).sort((a, b) => b.like - a.like);
		if (!twin || twin.like < ALIKE) return;
		const line = lineOf(desk, twin.task);
		if (twin.like >= SAME) throw new Error(confirmed ? `Not added: ${line} has the same title. Give yours one that tells them apart.` : `Not added, as this task exists already: ${line}. Use it instead.`);
		if (!confirmed) throw new Error(`Not added, as it may be the same as ${line}. Ask whoever asked you before adding it.`);
	}
	/** Tells those a task was newly given to, and whom it waits for or waited;
	* what came of it, in words. */
	async function tell(desk, args, task, before) {
		const { board, channel, post, viewer } = desk;
		const given = args.without_notifying === true ? [] : task.assignees.filter((pubkey) => pubkey !== viewer && !before.assignees.includes(pubkey));
		const asked = concerned(before.waiting, task.waiting, viewer);
		const waits = asked && board.snapshot().roster.has(asked) ? asked : void 0;
		if (!given.length && !waits) return "";
		const names = await desk.names([...given, ...waits ? [waits] : []]);
		const toldOf = (pubkey) => ({
			pubkey,
			handle: names.get(pubkey) ?? pubkey.slice(0, 8)
		});
		const people = given.map(toldOf);
		const everyone = [...people, ...waits ? [toldOf(waits)] : []];
		const told = [...new Set(everyone.map(({ handle }) => handle))].join(", ");
		try {
			const thread = await chatOf(board, channel, task, post);
			const chatting = {
				...task,
				thread
			};
			if (people.length) await tellAssigned(board, channel, chatting, people, post);
			if (waits) {
				const who = toldOf(waits);
				await tellWaiting(board, channel, chatting, before.waiting, who, post);
			}
			return `Told ${told} in the task's chat.`;
		} catch {
			return `Saved, but the message to ${told} couldn't be sent.`;
		}
	}
	const add$1 = async (desk, args) => {
		allow(desk, "addTasks");
		const title = named(required(args, "title", "what has to be done."));
		refuseTwin(desk, title, args.confirmed_different === true);
		const fields = await fieldsIn(desk, args, {
			links: [],
			refs: []
		});
		const task = await desk.board.addTask({
			...fields,
			title
		});
		return [
			`Added ${lineOf(desk, task)}`,
			linkTo({
				channel: desk.channel,
				task: task.id
			}),
			await tell(desk, args, task, {
				assignees: [],
				waiting: void 0
			})
		].filter(Boolean).join("\n");
	};
	const FIELD = {
		kind: "type",
		doneWhen: "done when",
		waiting: "waiting for"
	};
	/** Saves over what the agent last read of the task: what others changed since
	* stays, and what both changed is refused. */
	async function save(desk, task, changesTo) {
		const { board, read } = desk;
		const base = read.get(task.id) ?? task;
		const changes = await changesTo(base);
		if (!Object.keys(changes).length) throw new Error("Nothing to change: give the fields to change.");
		const result = await board.editTask(base, changes);
		if (result.status === "saved") {
			if (read.has(task.id)) read.set(task.id, {
				...base,
				...changes
			});
			return result.task;
		}
		const { fields, task: theirs } = result;
		read.set(task.id, {
			...base,
			...Object.fromEntries(fields.map((field) => [field, theirs[field]]))
		});
		const { lanes, modules } = board.snapshot();
		const now = (field) => field === "lane" ? laneFor(lanes, theirs).name : field === "module" ? modules.find(({ id }) => id === theirs.module)?.name : field === "waiting" ? theirs.waiting?.reason : theirs[field];
		throw new Error([
			`Not saved: someone else changed #${theirs.number} since you read it. It now has:`,
			...fields.map((field) => `${FIELD[field] ?? field}: ${now(field) || "nothing"}`),
			"Work that into yours, then try again."
		].join("\n"));
	}
	const edit = async (desk, args) => {
		allow(desk, "editTasks");
		const before = taskGiven(desk, args);
		const task = await save(desk, before, (base) => fieldsIn(desk, args, base));
		return [`Saved ${lineOf(desk, task)}`, await tell(desk, args, task, before)].filter(Boolean).join("\n");
	};
	const finish = async (desk, args) => {
		allow(desk, "editTasks");
		const { lanes } = desk.board.snapshot();
		const before = taskGiven(desk, args);
		const evidence = named(required(args, "evidence", "one line on why it's done."));
		const done = lanes.lanes.find(({ type }) => type === "done");
		const isDone = laneFor(lanes, before).type === "done";
		return `Finished ${lineOf(desk, await save(desk, before, async () => ({
			evidence,
			...!isDone && done && { lane: done.id }
		})))}`;
	};
	const remove = async (desk, args) => {
		allow(desk, "deleteTasks");
		const task = taskGiven(desk, args);
		await desk.board.deleteTask(task.id);
		return `Deleted ${lineOf(desk, task)}`;
	};

// src/tools.ts
/** What agents work with tasks by, and the tools it makes in Buzz Desktop. */
	/** Goes with every turn of every agent, so the rest is left to the tools. */
	const INSTRUCTIONS = "Each channel has a task board, shared by its people and agents. Read and change its tasks with the channel_tasks_* tools.";
	const text = (description) => ({
		type: "string",
		...description && { description }
	});
	const texts = (description) => ({
		type: "array",
		items: { type: "string" },
		description
	});
	const yes = (description) => ({
		type: "boolean",
		description
	});
	const choice = (values, description) => ({
		type: "string",
		enum: values,
		...description && { description }
	});
	const channel = text("A channel's id. Default: the channel you're working in.");
	const task = text("Its number, such as 12, or its link.");
	const fields = {
		title: text(),
		notes: text("Markdown."),
		lane: text("Its name."),
		type: choice(KINDS),
		priority: choice(PRIORITIES),
		due: text("A day, as 2026-12-31."),
		labels: texts("Names of the channel's labels. Replaces those it has."),
		module: text("Its name."),
		assigned_to: texts("Names of channel members, or \"me\". Replaces who it's assigned to now."),
		without_notifying: yes("Assign without telling people. Otherwise they're told in the task's chat."),
		done_when: text("One line on what finished looks like."),
		waiting_reason: text("The task can't go on without this: a question, or what has to come. One line."),
		waiting_for: text("Whom it waits for: a channel member's name. They're asked in the task's chat. Leave out for something outside the channel."),
		blocked_by: texts("Tasks to finish first, by number. Added to those it has."),
		links: texts("Web addresses, such as a pull request. Added to those it has.")
	};
	function operation(name, description, properties, required, command) {
		return {
			name,
			description,
			properties: {
				channel,
				...properties
			},
			required,
			async run(client, context, args, read) {
				const given = typeof args.channel === "string" && args.channel.trim();
				const linked = typeof args.task === "string" && placeIn(args.task.trim())?.channel;
				const at = given || linked || context.channel;
				if (!at) throw new Error("Which channel? Give channel, its id.");
				return atBoard(client, at, read, (desk) => command(desk, args));
			}
		};
	}
	const OPERATIONS = [
		operation("list", "List a channel's open tasks (number, lane, title, priority, due date, assignees). Filter to narrow.", {
			search: text("Words in the title or notes, or a number."),
			lane: text("Its name."),
			assigned_to: text("A member's name, \"me\" or \"nobody\"."),
			type: fields.type,
			priority: fields.priority,
			label: text("Its name."),
			module: text("Its name."),
			due: choice(DUES, "\"week\": today and the next seven days."),
			finished: yes("Also list done and canceled tasks."),
			archived: yes("List archived tasks instead.")
		}, [], list),
		operation("show", "Show one task in full: \"done when\", notes, linked tasks, chat. Read before starting a task.", { task }, ["task"], show),
		operation("add", "Add a task. If an open task looks the same, nothing is added and that task is named: tell the requester, and add yours only if they say it differs.", {
			...fields,
			confirmed_different: yes("Only after the person who asked said it's not the same task.")
		}, ["title"], add$1),
		operation("edit", "Change only the fields given. Move a task to In progress before starting; if the finished work needs a look, move it to Review and tell the reviewer. If blocked, set waiting_reason (and waiting_for if it's on a channel member); clear both when you resume. To mark done, use channel_tasks_finish.", {
			task,
			...fields,
			clear: {
				type: "array",
				items: choice(Object.keys(EMPTIED)),
				description: "Fields to empty."
			},
			archived: yes("true archives it, false brings it back.")
		}, ["task"], edit),
		operation("finish", "Mark a task done. Check its \"done when\" first, and give a one-line reason, e.g. the merged pull request.", {
			task,
			evidence: text("One line on why it's done.")
		}, ["task", "evidence"], finish),
		operation("delete", "Delete a task. Usually owner and admins only. To keep a task but put it away, archive it with channel_tasks_edit.", { task }, ["task"], remove)
	];
	/** By agent and conversation, while the app is open. */
	const reads = /* @__PURE__ */ new Map();
	const TOOLS = OPERATIONS.map(({ description, name, properties, required, run }) => ({
		name: `channel_tasks_${name}`,
		description,
		inputSchema: {
			type: "object",
			properties,
			required,
			additionalProperties: false
		},
		async call(client, context, args) {
			const reader = [
				client.key,
				context.channel,
				context.root
			].join();
			const read = reads.get(reader) ?? /* @__PURE__ */ new Map();
			reads.set(reader, read);
			return run(client, context, args, read);
		}
	}));
	function addTools(agents) {
		for (const one of TOOLS) agents.addTool(one);
		agents.addInstructions({
			id: "tasks",
			text: INSTRUCTIONS
		});
	}

// node_modules/.pnpm/@dnd-kit+utilities@3.2.2_react@19.3.1/node_modules/@dnd-kit/utilities/dist/utilities.esm.js
	const canUseDOM = typeof window !== "undefined" && typeof window.document !== "undefined" && typeof window.document.createElement !== "undefined";
	function isWindow(element) {
		const elementString = Object.prototype.toString.call(element);
		return elementString === "[object Window]" || elementString === "[object global]";
	}
	function isNode(node) {
		return "nodeType" in node;
	}
	function getWindow(target) {
		var _target$ownerDocument, _target$ownerDocument2;
		if (!target) return window;
		if (isWindow(target)) return target;
		if (!isNode(target)) return window;
		return (_target$ownerDocument = (_target$ownerDocument2 = target.ownerDocument) == null ? void 0 : _target$ownerDocument2.defaultView) != null ? _target$ownerDocument : window;
	}
	function isDocument(node) {
		const { Document } = getWindow(node);
		return node instanceof Document;
	}
	function isHTMLElement(node) {
		if (isWindow(node)) return false;
		return node instanceof getWindow(node).HTMLElement;
	}
	function isSVGElement(node) {
		return node instanceof getWindow(node).SVGElement;
	}
	function getOwnerDocument(target) {
		if (!target) return document;
		if (isWindow(target)) return target.document;
		if (!isNode(target)) return document;
		if (isDocument(target)) return target;
		if (isHTMLElement(target) || isSVGElement(target)) return target.ownerDocument;
		return document;
	}
	/**
	* A hook that resolves to useEffect on the server and useLayoutEffect on the client
	* @param callback {function} Callback function that is invoked when the dependencies of the hook change
	*/
	const useIsomorphicLayoutEffect = canUseDOM ? react.useLayoutEffect : react.useEffect;
	function useEvent(handler) {
		const handlerRef = (0, react.useRef)(handler);
		useIsomorphicLayoutEffect(() => {
			handlerRef.current = handler;
		});
		return (0, react.useCallback)(function() {
			for (var _len = arguments.length, args = new Array(_len), _key = 0; _key < _len; _key++) args[_key] = arguments[_key];
			return handlerRef.current == null ? void 0 : handlerRef.current(...args);
		}, []);
	}
	function useInterval() {
		const intervalRef = (0, react.useRef)(null);
		return [(0, react.useCallback)((listener, duration) => {
			intervalRef.current = setInterval(listener, duration);
		}, []), (0, react.useCallback)(() => {
			if (intervalRef.current !== null) {
				clearInterval(intervalRef.current);
				intervalRef.current = null;
			}
		}, [])];
	}
	function useLatestValue(value, dependencies) {
		if (dependencies === void 0) dependencies = [value];
		const valueRef = (0, react.useRef)(value);
		useIsomorphicLayoutEffect(() => {
			if (valueRef.current !== value) valueRef.current = value;
		}, dependencies);
		return valueRef;
	}
	function useLazyMemo(callback, dependencies) {
		const valueRef = (0, react.useRef)();
		return (0, react.useMemo)(() => {
			const newValue = callback(valueRef.current);
			valueRef.current = newValue;
			return newValue;
		}, [...dependencies]);
	}
	function useNodeRef(onChange) {
		const onChangeHandler = useEvent(onChange);
		const node = (0, react.useRef)(null);
		return [node, (0, react.useCallback)((element) => {
			if (element !== node.current) onChangeHandler?.(element, node.current);
			node.current = element;
		}, [])];
	}
	function usePrevious(value) {
		const ref = (0, react.useRef)();
		(0, react.useEffect)(() => {
			ref.current = value;
		}, [value]);
		return ref.current;
	}
	let ids = {};
	function useUniqueId(prefix, value) {
		return (0, react.useMemo)(() => {
			if (value) return value;
			const id = ids[prefix] == null ? 0 : ids[prefix] + 1;
			ids[prefix] = id;
			return prefix + "-" + id;
		}, [prefix, value]);
	}
	function createAdjustmentFn(modifier) {
		return function(object) {
			for (var _len = arguments.length, adjustments = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) adjustments[_key - 1] = arguments[_key];
			return adjustments.reduce((accumulator, adjustment) => {
				const entries = Object.entries(adjustment);
				for (const [key, valueAdjustment] of entries) {
					const value = accumulator[key];
					if (value != null) accumulator[key] = value + modifier * valueAdjustment;
				}
				return accumulator;
			}, { ...object });
		};
	}
	const add = /*#__PURE__*/ createAdjustmentFn(1);
	const subtract = /*#__PURE__*/ createAdjustmentFn(-1);
	function hasViewportRelativeCoordinates(event) {
		return "clientX" in event && "clientY" in event;
	}
	function isKeyboardEvent(event) {
		if (!event) return false;
		const { KeyboardEvent } = getWindow(event.target);
		return KeyboardEvent && event instanceof KeyboardEvent;
	}
	function isTouchEvent(event) {
		if (!event) return false;
		const { TouchEvent } = getWindow(event.target);
		return TouchEvent && event instanceof TouchEvent;
	}
	/**
	* Returns the normalized x and y coordinates for mouse and touch events.
	*/
	function getEventCoordinates(event) {
		if (isTouchEvent(event)) {
			if (event.touches && event.touches.length) {
				const { clientX: x, clientY: y } = event.touches[0];
				return {
					x,
					y
				};
			} else if (event.changedTouches && event.changedTouches.length) {
				const { clientX: x, clientY: y } = event.changedTouches[0];
				return {
					x,
					y
				};
			}
		}
		if (hasViewportRelativeCoordinates(event)) return {
			x: event.clientX,
			y: event.clientY
		};
		return null;
	}
	const CSS = /*#__PURE__*/ Object.freeze({
		Translate: { toString(transform) {
			if (!transform) return;
			const { x, y } = transform;
			return "translate3d(" + (x ? Math.round(x) : 0) + "px, " + (y ? Math.round(y) : 0) + "px, 0)";
		} },
		Scale: { toString(transform) {
			if (!transform) return;
			const { scaleX, scaleY } = transform;
			return "scaleX(" + scaleX + ") scaleY(" + scaleY + ")";
		} },
		Transform: { toString(transform) {
			if (!transform) return;
			return [CSS.Translate.toString(transform), CSS.Scale.toString(transform)].join(" ");
		} },
		Transition: { toString(_ref) {
			let { property, duration, easing } = _ref;
			return property + " " + duration + "ms " + easing;
		} }
	});
	const SELECTOR = "a,frame,iframe,input:not([type=hidden]):not(:disabled),select:not(:disabled),textarea:not(:disabled),button:not(:disabled),*[tabindex]";
	function findFirstFocusableNode(element) {
		if (element.matches(SELECTOR)) return element;
		return element.querySelector(SELECTOR);
	}

// node_modules/.pnpm/@dnd-kit+accessibility@3.1.1_react@19.3.1/node_modules/@dnd-kit/accessibility/dist/accessibility.esm.js
	const hiddenStyles = { display: "none" };
	function HiddenText(_ref) {
		let { id, value } = _ref;
		return react.default.createElement("div", {
			id,
			style: hiddenStyles
		}, value);
	}
	function LiveRegion(_ref) {
		let { id, announcement, ariaLiveType = "assertive" } = _ref;
		return react.default.createElement("div", {
			id,
			style: {
				position: "fixed",
				top: 0,
				left: 0,
				width: 1,
				height: 1,
				margin: -1,
				border: 0,
				padding: 0,
				overflow: "hidden",
				clip: "rect(0 0 0 0)",
				clipPath: "inset(100%)",
				whiteSpace: "nowrap"
			},
			role: "status",
			"aria-live": ariaLiveType,
			"aria-atomic": true
		}, announcement);
	}
	function useAnnouncement() {
		const [announcement, setAnnouncement] = (0, react.useState)("");
		return {
			announce: (0, react.useCallback)((value) => {
				if (value != null) setAnnouncement(value);
			}, []),
			announcement
		};
	}

// node_modules/.pnpm/@dnd-kit+core@6.3.1_react-dom@19.3.1_react@19.3.1__react@19.3.1/node_modules/@dnd-kit/core/dist/core.esm.js
	const DndMonitorContext = /*#__PURE__*/ (0, react.createContext)(null);
	function useDndMonitor(listener) {
		const registerListener = (0, react.useContext)(DndMonitorContext);
		(0, react.useEffect)(() => {
			if (!registerListener) throw new Error("useDndMonitor must be used within a children of <DndContext>");
			return registerListener(listener);
		}, [listener, registerListener]);
	}
	function useDndMonitorProvider() {
		const [listeners] = (0, react.useState)(() => /* @__PURE__ */ new Set());
		const registerListener = (0, react.useCallback)((listener) => {
			listeners.add(listener);
			return () => listeners.delete(listener);
		}, [listeners]);
		return [(0, react.useCallback)((_ref) => {
			let { type, event } = _ref;
			listeners.forEach((listener) => {
				var _listener$type;
				return (_listener$type = listener[type]) == null ? void 0 : _listener$type.call(listener, event);
			});
		}, [listeners]), registerListener];
	}
	const defaultScreenReaderInstructions = { draggable: "\n    To pick up a draggable item, press the space bar.\n    While dragging, use the arrow keys to move the item.\n    Press space again to drop the item in its new position, or press escape to cancel.\n  " };
	const defaultAnnouncements = {
		onDragStart(_ref) {
			let { active } = _ref;
			return "Picked up draggable item " + active.id + ".";
		},
		onDragOver(_ref2) {
			let { active, over } = _ref2;
			if (over) return "Draggable item " + active.id + " was moved over droppable area " + over.id + ".";
			return "Draggable item " + active.id + " is no longer over a droppable area.";
		},
		onDragEnd(_ref3) {
			let { active, over } = _ref3;
			if (over) return "Draggable item " + active.id + " was dropped over droppable area " + over.id;
			return "Draggable item " + active.id + " was dropped.";
		},
		onDragCancel(_ref4) {
			let { active } = _ref4;
			return "Dragging was cancelled. Draggable item " + active.id + " was dropped.";
		}
	};
	function Accessibility(_ref) {
		let { announcements = defaultAnnouncements, container, hiddenTextDescribedById, screenReaderInstructions = defaultScreenReaderInstructions } = _ref;
		const { announce, announcement } = useAnnouncement();
		const liveRegionId = useUniqueId("DndLiveRegion");
		const [mounted, setMounted] = (0, react.useState)(false);
		(0, react.useEffect)(() => {
			setMounted(true);
		}, []);
		useDndMonitor((0, react.useMemo)(() => ({
			onDragStart(_ref2) {
				let { active } = _ref2;
				announce(announcements.onDragStart({ active }));
			},
			onDragMove(_ref3) {
				let { active, over } = _ref3;
				if (announcements.onDragMove) announce(announcements.onDragMove({
					active,
					over
				}));
			},
			onDragOver(_ref4) {
				let { active, over } = _ref4;
				announce(announcements.onDragOver({
					active,
					over
				}));
			},
			onDragEnd(_ref5) {
				let { active, over } = _ref5;
				announce(announcements.onDragEnd({
					active,
					over
				}));
			},
			onDragCancel(_ref6) {
				let { active, over } = _ref6;
				announce(announcements.onDragCancel({
					active,
					over
				}));
			}
		}), [announce, announcements]));
		if (!mounted) return null;
		const markup = react.default.createElement(react.default.Fragment, null, react.default.createElement(HiddenText, {
			id: hiddenTextDescribedById,
			value: screenReaderInstructions.draggable
		}), react.default.createElement(LiveRegion, {
			id: liveRegionId,
			announcement
		}));
		return container ? (0, react_dom.createPortal)(markup, container) : markup;
	}
	var Action;
	(function(Action) {
		Action["DragStart"] = "dragStart";
		Action["DragMove"] = "dragMove";
		Action["DragEnd"] = "dragEnd";
		Action["DragCancel"] = "dragCancel";
		Action["DragOver"] = "dragOver";
		Action["RegisterDroppable"] = "registerDroppable";
		Action["SetDroppableDisabled"] = "setDroppableDisabled";
		Action["UnregisterDroppable"] = "unregisterDroppable";
	})(Action || (Action = {}));
	function noop() {}
	function useSensor(sensor, options) {
		return (0, react.useMemo)(() => ({
			sensor,
			options: options != null ? options : {}
		}), [sensor, options]);
	}
	function useSensors() {
		for (var _len = arguments.length, sensors = new Array(_len), _key = 0; _key < _len; _key++) sensors[_key] = arguments[_key];
		return (0, react.useMemo)(() => [...sensors].filter((sensor) => sensor != null), [...sensors]);
	}
	const defaultCoordinates = /*#__PURE__*/ Object.freeze({
		x: 0,
		y: 0
	});
	function getRelativeTransformOrigin(event, rect) {
		const eventCoordinates = getEventCoordinates(event);
		if (!eventCoordinates) return "0 0";
		const transformOrigin = {
			x: (eventCoordinates.x - rect.left) / rect.width * 100,
			y: (eventCoordinates.y - rect.top) / rect.height * 100
		};
		return transformOrigin.x + "% " + transformOrigin.y + "%";
	}
	/**
	* Sort collisions from greatest to smallest value
	*/
	function sortCollisionsDesc(_ref3, _ref4) {
		let { data: { value: a } } = _ref3;
		let { data: { value: b } } = _ref4;
		return b - a;
	}
	function getFirstCollision(collisions, property) {
		if (!collisions || collisions.length === 0) return null;
		const [firstCollision] = collisions;
		return property ? firstCollision[property] : firstCollision;
	}
	/**
	* Returns the intersecting rectangle area between two rectangles
	*/
	function getIntersectionRatio(entry, target) {
		const top = Math.max(target.top, entry.top);
		const left = Math.max(target.left, entry.left);
		const right = Math.min(target.left + target.width, entry.left + entry.width);
		const bottom = Math.min(target.top + target.height, entry.top + entry.height);
		const width = right - left;
		const height = bottom - top;
		if (left < right && top < bottom) {
			const targetArea = target.width * target.height;
			const entryArea = entry.width * entry.height;
			const intersectionArea = width * height;
			const intersectionRatio = intersectionArea / (targetArea + entryArea - intersectionArea);
			return Number(intersectionRatio.toFixed(4));
		}
		return 0;
	}
	/**
	* Returns the rectangles that has the greatest intersection area with a given
	* rectangle in an array of rectangles.
	*/
	const rectIntersection = (_ref) => {
		let { collisionRect, droppableRects, droppableContainers } = _ref;
		const collisions = [];
		for (const droppableContainer of droppableContainers) {
			const { id } = droppableContainer;
			const rect = droppableRects.get(id);
			if (rect) {
				const intersectionRatio = getIntersectionRatio(rect, collisionRect);
				if (intersectionRatio > 0) collisions.push({
					id,
					data: {
						droppableContainer,
						value: intersectionRatio
					}
				});
			}
		}
		return collisions.sort(sortCollisionsDesc);
	};
	function adjustScale(transform, rect1, rect2) {
		return {
			...transform,
			scaleX: rect1 && rect2 ? rect1.width / rect2.width : 1,
			scaleY: rect1 && rect2 ? rect1.height / rect2.height : 1
		};
	}
	function getRectDelta(rect1, rect2) {
		return rect1 && rect2 ? {
			x: rect1.left - rect2.left,
			y: rect1.top - rect2.top
		} : defaultCoordinates;
	}
	function createRectAdjustmentFn(modifier) {
		return function adjustClientRect(rect) {
			for (var _len = arguments.length, adjustments = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) adjustments[_key - 1] = arguments[_key];
			return adjustments.reduce((acc, adjustment) => ({
				...acc,
				top: acc.top + modifier * adjustment.y,
				bottom: acc.bottom + modifier * adjustment.y,
				left: acc.left + modifier * adjustment.x,
				right: acc.right + modifier * adjustment.x
			}), { ...rect });
		};
	}
	const getAdjustedRect = /*#__PURE__*/ createRectAdjustmentFn(1);
	function parseTransform(transform) {
		if (transform.startsWith("matrix3d(")) {
			const transformArray = transform.slice(9, -1).split(/, /);
			return {
				x: +transformArray[12],
				y: +transformArray[13],
				scaleX: +transformArray[0],
				scaleY: +transformArray[5]
			};
		} else if (transform.startsWith("matrix(")) {
			const transformArray = transform.slice(7, -1).split(/, /);
			return {
				x: +transformArray[4],
				y: +transformArray[5],
				scaleX: +transformArray[0],
				scaleY: +transformArray[3]
			};
		}
		return null;
	}
	function inverseTransform(rect, transform, transformOrigin) {
		const parsedTransform = parseTransform(transform);
		if (!parsedTransform) return rect;
		const { scaleX, scaleY, x: translateX, y: translateY } = parsedTransform;
		const x = rect.left - translateX - (1 - scaleX) * parseFloat(transformOrigin);
		const y = rect.top - translateY - (1 - scaleY) * parseFloat(transformOrigin.slice(transformOrigin.indexOf(" ") + 1));
		const w = scaleX ? rect.width / scaleX : rect.width;
		const h = scaleY ? rect.height / scaleY : rect.height;
		return {
			width: w,
			height: h,
			top: y,
			right: x + w,
			bottom: y + h,
			left: x
		};
	}
	const defaultOptions = { ignoreTransform: false };
	/**
	* Returns the bounding client rect of an element relative to the viewport.
	*/
	function getClientRect(element, options) {
		if (options === void 0) options = defaultOptions;
		let rect = element.getBoundingClientRect();
		if (options.ignoreTransform) {
			const { transform, transformOrigin } = getWindow(element).getComputedStyle(element);
			if (transform) rect = inverseTransform(rect, transform, transformOrigin);
		}
		const { top, left, width, height, bottom, right } = rect;
		return {
			top,
			left,
			width,
			height,
			bottom,
			right
		};
	}
	/**
	* Returns the bounding client rect of an element relative to the viewport.
	*
	* @remarks
	* The ClientRect returned by this method does not take into account transforms
	* applied to the element it measures.
	*
	*/
	function getTransformAgnosticClientRect(element) {
		return getClientRect(element, { ignoreTransform: true });
	}
	function getWindowClientRect(element) {
		const width = element.innerWidth;
		const height = element.innerHeight;
		return {
			top: 0,
			left: 0,
			right: width,
			bottom: height,
			width,
			height
		};
	}
	function isFixed(node, computedStyle) {
		if (computedStyle === void 0) computedStyle = getWindow(node).getComputedStyle(node);
		return computedStyle.position === "fixed";
	}
	function isScrollable(element, computedStyle) {
		if (computedStyle === void 0) computedStyle = getWindow(element).getComputedStyle(element);
		const overflowRegex = /(auto|scroll|overlay)/;
		return [
			"overflow",
			"overflowX",
			"overflowY"
		].some((property) => {
			const value = computedStyle[property];
			return typeof value === "string" ? overflowRegex.test(value) : false;
		});
	}
	function getScrollableAncestors(element, limit) {
		const scrollParents = [];
		function findScrollableAncestors(node) {
			if (limit != null && scrollParents.length >= limit) return scrollParents;
			if (!node) return scrollParents;
			if (isDocument(node) && node.scrollingElement != null && !scrollParents.includes(node.scrollingElement)) {
				scrollParents.push(node.scrollingElement);
				return scrollParents;
			}
			if (!isHTMLElement(node) || isSVGElement(node)) return scrollParents;
			if (scrollParents.includes(node)) return scrollParents;
			const computedStyle = getWindow(element).getComputedStyle(node);
			if (node !== element) {
				if (isScrollable(node, computedStyle)) scrollParents.push(node);
			}
			if (isFixed(node, computedStyle)) return scrollParents;
			return findScrollableAncestors(node.parentNode);
		}
		if (!element) return scrollParents;
		return findScrollableAncestors(element);
	}
	function getFirstScrollableAncestor(node) {
		const [firstScrollableAncestor] = getScrollableAncestors(node, 1);
		return firstScrollableAncestor != null ? firstScrollableAncestor : null;
	}
	function getScrollableElement(element) {
		if (!canUseDOM || !element) return null;
		if (isWindow(element)) return element;
		if (!isNode(element)) return null;
		if (isDocument(element) || element === getOwnerDocument(element).scrollingElement) return window;
		if (isHTMLElement(element)) return element;
		return null;
	}
	function getScrollXCoordinate(element) {
		if (isWindow(element)) return element.scrollX;
		return element.scrollLeft;
	}
	function getScrollYCoordinate(element) {
		if (isWindow(element)) return element.scrollY;
		return element.scrollTop;
	}
	function getScrollCoordinates(element) {
		return {
			x: getScrollXCoordinate(element),
			y: getScrollYCoordinate(element)
		};
	}
	var Direction;
	(function(Direction) {
		Direction[Direction["Forward"] = 1] = "Forward";
		Direction[Direction["Backward"] = -1] = "Backward";
	})(Direction || (Direction = {}));
	function isDocumentScrollingElement(element) {
		if (!canUseDOM || !element) return false;
		return element === document.scrollingElement;
	}
	function getScrollPosition(scrollingContainer) {
		const minScroll = {
			x: 0,
			y: 0
		};
		const dimensions = isDocumentScrollingElement(scrollingContainer) ? {
			height: window.innerHeight,
			width: window.innerWidth
		} : {
			height: scrollingContainer.clientHeight,
			width: scrollingContainer.clientWidth
		};
		const maxScroll = {
			x: scrollingContainer.scrollWidth - dimensions.width,
			y: scrollingContainer.scrollHeight - dimensions.height
		};
		return {
			isTop: scrollingContainer.scrollTop <= minScroll.y,
			isLeft: scrollingContainer.scrollLeft <= minScroll.x,
			isBottom: scrollingContainer.scrollTop >= maxScroll.y,
			isRight: scrollingContainer.scrollLeft >= maxScroll.x,
			maxScroll,
			minScroll
		};
	}
	const defaultThreshold = {
		x: .2,
		y: .2
	};
	function getScrollDirectionAndSpeed(scrollContainer, scrollContainerRect, _ref, acceleration, thresholdPercentage) {
		let { top, left, right, bottom } = _ref;
		if (acceleration === void 0) acceleration = 10;
		if (thresholdPercentage === void 0) thresholdPercentage = defaultThreshold;
		const { isTop, isBottom, isLeft, isRight } = getScrollPosition(scrollContainer);
		const direction = {
			x: 0,
			y: 0
		};
		const speed = {
			x: 0,
			y: 0
		};
		const threshold = {
			height: scrollContainerRect.height * thresholdPercentage.y,
			width: scrollContainerRect.width * thresholdPercentage.x
		};
		if (!isTop && top <= scrollContainerRect.top + threshold.height) {
			direction.y = Direction.Backward;
			speed.y = acceleration * Math.abs((scrollContainerRect.top + threshold.height - top) / threshold.height);
		} else if (!isBottom && bottom >= scrollContainerRect.bottom - threshold.height) {
			direction.y = Direction.Forward;
			speed.y = acceleration * Math.abs((scrollContainerRect.bottom - threshold.height - bottom) / threshold.height);
		}
		if (!isRight && right >= scrollContainerRect.right - threshold.width) {
			direction.x = Direction.Forward;
			speed.x = acceleration * Math.abs((scrollContainerRect.right - threshold.width - right) / threshold.width);
		} else if (!isLeft && left <= scrollContainerRect.left + threshold.width) {
			direction.x = Direction.Backward;
			speed.x = acceleration * Math.abs((scrollContainerRect.left + threshold.width - left) / threshold.width);
		}
		return {
			direction,
			speed
		};
	}
	function getScrollElementRect(element) {
		if (element === document.scrollingElement) {
			const { innerWidth, innerHeight } = window;
			return {
				top: 0,
				left: 0,
				right: innerWidth,
				bottom: innerHeight,
				width: innerWidth,
				height: innerHeight
			};
		}
		const { top, left, right, bottom } = element.getBoundingClientRect();
		return {
			top,
			left,
			right,
			bottom,
			width: element.clientWidth,
			height: element.clientHeight
		};
	}
	function getScrollOffsets(scrollableAncestors) {
		return scrollableAncestors.reduce((acc, node) => {
			return add(acc, getScrollCoordinates(node));
		}, defaultCoordinates);
	}
	function getScrollXOffset(scrollableAncestors) {
		return scrollableAncestors.reduce((acc, node) => {
			return acc + getScrollXCoordinate(node);
		}, 0);
	}
	function getScrollYOffset(scrollableAncestors) {
		return scrollableAncestors.reduce((acc, node) => {
			return acc + getScrollYCoordinate(node);
		}, 0);
	}
	function scrollIntoViewIfNeeded(element, measure) {
		if (measure === void 0) measure = getClientRect;
		if (!element) return;
		const { top, left, bottom, right } = measure(element);
		if (!getFirstScrollableAncestor(element)) return;
		if (bottom <= 0 || right <= 0 || top >= window.innerHeight || left >= window.innerWidth) element.scrollIntoView({
			block: "center",
			inline: "center"
		});
	}
	const properties = [[
		"x",
		["left", "right"],
		getScrollXOffset
	], [
		"y",
		["top", "bottom"],
		getScrollYOffset
	]];
	var Rect = class {
		constructor(rect, element) {
			this.rect = void 0;
			this.width = void 0;
			this.height = void 0;
			this.top = void 0;
			this.bottom = void 0;
			this.right = void 0;
			this.left = void 0;
			const scrollableAncestors = getScrollableAncestors(element);
			const scrollOffsets = getScrollOffsets(scrollableAncestors);
			this.rect = { ...rect };
			this.width = rect.width;
			this.height = rect.height;
			for (const [axis, keys, getScrollOffset] of properties) for (const key of keys) Object.defineProperty(this, key, {
				get: () => {
					const currentOffsets = getScrollOffset(scrollableAncestors);
					const scrollOffsetsDeltla = scrollOffsets[axis] - currentOffsets;
					return this.rect[key] + scrollOffsetsDeltla;
				},
				enumerable: true
			});
			Object.defineProperty(this, "rect", { enumerable: false });
		}
	};
	var Listeners = class {
		constructor(target) {
			this.target = void 0;
			this.listeners = [];
			this.removeAll = () => {
				this.listeners.forEach((listener) => {
					var _this$target;
					return (_this$target = this.target) == null ? void 0 : _this$target.removeEventListener(...listener);
				});
			};
			this.target = target;
		}
		add(eventName, handler, options) {
			var _this$target2;
			(_this$target2 = this.target) == null || _this$target2.addEventListener(eventName, handler, options);
			this.listeners.push([
				eventName,
				handler,
				options
			]);
		}
	};
	function getEventListenerTarget(target) {
		const { EventTarget } = getWindow(target);
		return target instanceof EventTarget ? target : getOwnerDocument(target);
	}
	function hasExceededDistance(delta, measurement) {
		const dx = Math.abs(delta.x);
		const dy = Math.abs(delta.y);
		if (typeof measurement === "number") return Math.sqrt(dx ** 2 + dy ** 2) > measurement;
		if ("x" in measurement && "y" in measurement) return dx > measurement.x && dy > measurement.y;
		if ("x" in measurement) return dx > measurement.x;
		if ("y" in measurement) return dy > measurement.y;
		return false;
	}
	var EventName;
	(function(EventName) {
		EventName["Click"] = "click";
		EventName["DragStart"] = "dragstart";
		EventName["Keydown"] = "keydown";
		EventName["ContextMenu"] = "contextmenu";
		EventName["Resize"] = "resize";
		EventName["SelectionChange"] = "selectionchange";
		EventName["VisibilityChange"] = "visibilitychange";
	})(EventName || (EventName = {}));
	function preventDefault(event) {
		event.preventDefault();
	}
	function stopPropagation(event) {
		event.stopPropagation();
	}
	var KeyboardCode;
	(function(KeyboardCode) {
		KeyboardCode["Space"] = "Space";
		KeyboardCode["Down"] = "ArrowDown";
		KeyboardCode["Right"] = "ArrowRight";
		KeyboardCode["Left"] = "ArrowLeft";
		KeyboardCode["Up"] = "ArrowUp";
		KeyboardCode["Esc"] = "Escape";
		KeyboardCode["Enter"] = "Enter";
		KeyboardCode["Tab"] = "Tab";
	})(KeyboardCode || (KeyboardCode = {}));
	const defaultKeyboardCodes = {
		start: [KeyboardCode.Space, KeyboardCode.Enter],
		cancel: [KeyboardCode.Esc],
		end: [
			KeyboardCode.Space,
			KeyboardCode.Enter,
			KeyboardCode.Tab
		]
	};
	const defaultKeyboardCoordinateGetter = (event, _ref) => {
		let { currentCoordinates } = _ref;
		switch (event.code) {
			case KeyboardCode.Right: return {
				...currentCoordinates,
				x: currentCoordinates.x + 25
			};
			case KeyboardCode.Left: return {
				...currentCoordinates,
				x: currentCoordinates.x - 25
			};
			case KeyboardCode.Down: return {
				...currentCoordinates,
				y: currentCoordinates.y + 25
			};
			case KeyboardCode.Up: return {
				...currentCoordinates,
				y: currentCoordinates.y - 25
			};
		}
	};
	var KeyboardSensor = class {
		constructor(props) {
			this.props = void 0;
			this.autoScrollEnabled = false;
			this.referenceCoordinates = void 0;
			this.listeners = void 0;
			this.windowListeners = void 0;
			this.props = props;
			const { event: { target } } = props;
			this.props = props;
			this.listeners = new Listeners(getOwnerDocument(target));
			this.windowListeners = new Listeners(getWindow(target));
			this.handleKeyDown = this.handleKeyDown.bind(this);
			this.handleCancel = this.handleCancel.bind(this);
			this.attach();
		}
		attach() {
			this.handleStart();
			this.windowListeners.add(EventName.Resize, this.handleCancel);
			this.windowListeners.add(EventName.VisibilityChange, this.handleCancel);
			setTimeout(() => this.listeners.add(EventName.Keydown, this.handleKeyDown));
		}
		handleStart() {
			const { activeNode, onStart } = this.props;
			const node = activeNode.node.current;
			if (node) scrollIntoViewIfNeeded(node);
			onStart(defaultCoordinates);
		}
		handleKeyDown(event) {
			if (isKeyboardEvent(event)) {
				const { active, context, options } = this.props;
				const { keyboardCodes = defaultKeyboardCodes, coordinateGetter = defaultKeyboardCoordinateGetter, scrollBehavior = "smooth" } = options;
				const { code } = event;
				if (keyboardCodes.end.includes(code)) {
					this.handleEnd(event);
					return;
				}
				if (keyboardCodes.cancel.includes(code)) {
					this.handleCancel(event);
					return;
				}
				const { collisionRect } = context.current;
				const currentCoordinates = collisionRect ? {
					x: collisionRect.left,
					y: collisionRect.top
				} : defaultCoordinates;
				if (!this.referenceCoordinates) this.referenceCoordinates = currentCoordinates;
				const newCoordinates = coordinateGetter(event, {
					active,
					context: context.current,
					currentCoordinates
				});
				if (newCoordinates) {
					const coordinatesDelta = subtract(newCoordinates, currentCoordinates);
					const scrollDelta = {
						x: 0,
						y: 0
					};
					const { scrollableAncestors } = context.current;
					for (const scrollContainer of scrollableAncestors) {
						const direction = event.code;
						const { isTop, isRight, isLeft, isBottom, maxScroll, minScroll } = getScrollPosition(scrollContainer);
						const scrollElementRect = getScrollElementRect(scrollContainer);
						const clampedCoordinates = {
							x: Math.min(direction === KeyboardCode.Right ? scrollElementRect.right - scrollElementRect.width / 2 : scrollElementRect.right, Math.max(direction === KeyboardCode.Right ? scrollElementRect.left : scrollElementRect.left + scrollElementRect.width / 2, newCoordinates.x)),
							y: Math.min(direction === KeyboardCode.Down ? scrollElementRect.bottom - scrollElementRect.height / 2 : scrollElementRect.bottom, Math.max(direction === KeyboardCode.Down ? scrollElementRect.top : scrollElementRect.top + scrollElementRect.height / 2, newCoordinates.y))
						};
						const canScrollX = direction === KeyboardCode.Right && !isRight || direction === KeyboardCode.Left && !isLeft;
						const canScrollY = direction === KeyboardCode.Down && !isBottom || direction === KeyboardCode.Up && !isTop;
						if (canScrollX && clampedCoordinates.x !== newCoordinates.x) {
							const newScrollCoordinates = scrollContainer.scrollLeft + coordinatesDelta.x;
							const canScrollToNewCoordinates = direction === KeyboardCode.Right && newScrollCoordinates <= maxScroll.x || direction === KeyboardCode.Left && newScrollCoordinates >= minScroll.x;
							if (canScrollToNewCoordinates && !coordinatesDelta.y) {
								scrollContainer.scrollTo({
									left: newScrollCoordinates,
									behavior: scrollBehavior
								});
								return;
							}
							if (canScrollToNewCoordinates) scrollDelta.x = scrollContainer.scrollLeft - newScrollCoordinates;
							else scrollDelta.x = direction === KeyboardCode.Right ? scrollContainer.scrollLeft - maxScroll.x : scrollContainer.scrollLeft - minScroll.x;
							if (scrollDelta.x) scrollContainer.scrollBy({
								left: -scrollDelta.x,
								behavior: scrollBehavior
							});
							break;
						} else if (canScrollY && clampedCoordinates.y !== newCoordinates.y) {
							const newScrollCoordinates = scrollContainer.scrollTop + coordinatesDelta.y;
							const canScrollToNewCoordinates = direction === KeyboardCode.Down && newScrollCoordinates <= maxScroll.y || direction === KeyboardCode.Up && newScrollCoordinates >= minScroll.y;
							if (canScrollToNewCoordinates && !coordinatesDelta.x) {
								scrollContainer.scrollTo({
									top: newScrollCoordinates,
									behavior: scrollBehavior
								});
								return;
							}
							if (canScrollToNewCoordinates) scrollDelta.y = scrollContainer.scrollTop - newScrollCoordinates;
							else scrollDelta.y = direction === KeyboardCode.Down ? scrollContainer.scrollTop - maxScroll.y : scrollContainer.scrollTop - minScroll.y;
							if (scrollDelta.y) scrollContainer.scrollBy({
								top: -scrollDelta.y,
								behavior: scrollBehavior
							});
							break;
						}
					}
					this.handleMove(event, add(subtract(newCoordinates, this.referenceCoordinates), scrollDelta));
				}
			}
		}
		handleMove(event, coordinates) {
			const { onMove } = this.props;
			event.preventDefault();
			onMove(coordinates);
		}
		handleEnd(event) {
			const { onEnd } = this.props;
			event.preventDefault();
			this.detach();
			onEnd();
		}
		handleCancel(event) {
			const { onCancel } = this.props;
			event.preventDefault();
			this.detach();
			onCancel();
		}
		detach() {
			this.listeners.removeAll();
			this.windowListeners.removeAll();
		}
	};
	KeyboardSensor.activators = [{
		eventName: "onKeyDown",
		handler: (event, _ref, _ref2) => {
			let { keyboardCodes = defaultKeyboardCodes, onActivation } = _ref;
			let { active } = _ref2;
			const { code } = event.nativeEvent;
			if (keyboardCodes.start.includes(code)) {
				const activator = active.activatorNode.current;
				if (activator && event.target !== activator) return false;
				event.preventDefault();
				onActivation?.({ event: event.nativeEvent });
				return true;
			}
			return false;
		}
	}];
	function isDistanceConstraint(constraint) {
		return Boolean(constraint && "distance" in constraint);
	}
	function isDelayConstraint(constraint) {
		return Boolean(constraint && "delay" in constraint);
	}
	var AbstractPointerSensor = class {
		constructor(props, events, listenerTarget) {
			var _getEventCoordinates;
			if (listenerTarget === void 0) listenerTarget = getEventListenerTarget(props.event.target);
			this.props = void 0;
			this.events = void 0;
			this.autoScrollEnabled = true;
			this.document = void 0;
			this.activated = false;
			this.initialCoordinates = void 0;
			this.timeoutId = null;
			this.listeners = void 0;
			this.documentListeners = void 0;
			this.windowListeners = void 0;
			this.props = props;
			this.events = events;
			const { event } = props;
			const { target } = event;
			this.props = props;
			this.events = events;
			this.document = getOwnerDocument(target);
			this.documentListeners = new Listeners(this.document);
			this.listeners = new Listeners(listenerTarget);
			this.windowListeners = new Listeners(getWindow(target));
			this.initialCoordinates = (_getEventCoordinates = getEventCoordinates(event)) != null ? _getEventCoordinates : defaultCoordinates;
			this.handleStart = this.handleStart.bind(this);
			this.handleMove = this.handleMove.bind(this);
			this.handleEnd = this.handleEnd.bind(this);
			this.handleCancel = this.handleCancel.bind(this);
			this.handleKeydown = this.handleKeydown.bind(this);
			this.removeTextSelection = this.removeTextSelection.bind(this);
			this.attach();
		}
		attach() {
			const { events, props: { options: { activationConstraint, bypassActivationConstraint } } } = this;
			this.listeners.add(events.move.name, this.handleMove, { passive: false });
			this.listeners.add(events.end.name, this.handleEnd);
			if (events.cancel) this.listeners.add(events.cancel.name, this.handleCancel);
			this.windowListeners.add(EventName.Resize, this.handleCancel);
			this.windowListeners.add(EventName.DragStart, preventDefault);
			this.windowListeners.add(EventName.VisibilityChange, this.handleCancel);
			this.windowListeners.add(EventName.ContextMenu, preventDefault);
			this.documentListeners.add(EventName.Keydown, this.handleKeydown);
			if (activationConstraint) {
				if (bypassActivationConstraint != null && bypassActivationConstraint({
					event: this.props.event,
					activeNode: this.props.activeNode,
					options: this.props.options
				})) return this.handleStart();
				if (isDelayConstraint(activationConstraint)) {
					this.timeoutId = setTimeout(this.handleStart, activationConstraint.delay);
					this.handlePending(activationConstraint);
					return;
				}
				if (isDistanceConstraint(activationConstraint)) {
					this.handlePending(activationConstraint);
					return;
				}
			}
			this.handleStart();
		}
		detach() {
			this.listeners.removeAll();
			this.windowListeners.removeAll();
			setTimeout(this.documentListeners.removeAll, 50);
			if (this.timeoutId !== null) {
				clearTimeout(this.timeoutId);
				this.timeoutId = null;
			}
		}
		handlePending(constraint, offset) {
			const { active, onPending } = this.props;
			onPending(active, constraint, this.initialCoordinates, offset);
		}
		handleStart() {
			const { initialCoordinates } = this;
			const { onStart } = this.props;
			if (initialCoordinates) {
				this.activated = true;
				this.documentListeners.add(EventName.Click, stopPropagation, { capture: true });
				this.removeTextSelection();
				this.documentListeners.add(EventName.SelectionChange, this.removeTextSelection);
				onStart(initialCoordinates);
			}
		}
		handleMove(event) {
			var _getEventCoordinates2;
			const { activated, initialCoordinates, props } = this;
			const { onMove, options: { activationConstraint } } = props;
			if (!initialCoordinates) return;
			const coordinates = (_getEventCoordinates2 = getEventCoordinates(event)) != null ? _getEventCoordinates2 : defaultCoordinates;
			const delta = subtract(initialCoordinates, coordinates);
			if (!activated && activationConstraint) {
				if (isDistanceConstraint(activationConstraint)) {
					if (activationConstraint.tolerance != null && hasExceededDistance(delta, activationConstraint.tolerance)) return this.handleCancel();
					if (hasExceededDistance(delta, activationConstraint.distance)) return this.handleStart();
				}
				if (isDelayConstraint(activationConstraint)) {
					if (hasExceededDistance(delta, activationConstraint.tolerance)) return this.handleCancel();
				}
				this.handlePending(activationConstraint, delta);
				return;
			}
			if (event.cancelable) event.preventDefault();
			onMove(coordinates);
		}
		handleEnd() {
			const { onAbort, onEnd } = this.props;
			this.detach();
			if (!this.activated) onAbort(this.props.active);
			onEnd();
		}
		handleCancel() {
			const { onAbort, onCancel } = this.props;
			this.detach();
			if (!this.activated) onAbort(this.props.active);
			onCancel();
		}
		handleKeydown(event) {
			if (event.code === KeyboardCode.Esc) this.handleCancel();
		}
		removeTextSelection() {
			var _this$document$getSel;
			(_this$document$getSel = this.document.getSelection()) == null || _this$document$getSel.removeAllRanges();
		}
	};
	const events = {
		cancel: { name: "pointercancel" },
		move: { name: "pointermove" },
		end: { name: "pointerup" }
	};
	var PointerSensor = class extends AbstractPointerSensor {
		constructor(props) {
			const { event } = props;
			const listenerTarget = getOwnerDocument(event.target);
			super(props, events, listenerTarget);
		}
	};
	PointerSensor.activators = [{
		eventName: "onPointerDown",
		handler: (_ref, _ref2) => {
			let { nativeEvent: event } = _ref;
			let { onActivation } = _ref2;
			if (!event.isPrimary || event.button !== 0) return false;
			onActivation?.({ event });
			return true;
		}
	}];
	const events$1 = {
		move: { name: "mousemove" },
		end: { name: "mouseup" }
	};
	var MouseButton;
	(function(MouseButton) {
		MouseButton[MouseButton["RightClick"] = 2] = "RightClick";
	})(MouseButton || (MouseButton = {}));
	var MouseSensor = class extends AbstractPointerSensor {
		constructor(props) {
			super(props, events$1, getOwnerDocument(props.event.target));
		}
	};
	MouseSensor.activators = [{
		eventName: "onMouseDown",
		handler: (_ref, _ref2) => {
			let { nativeEvent: event } = _ref;
			let { onActivation } = _ref2;
			if (event.button === MouseButton.RightClick) return false;
			onActivation?.({ event });
			return true;
		}
	}];
	const events$2 = {
		cancel: { name: "touchcancel" },
		move: { name: "touchmove" },
		end: { name: "touchend" }
	};
	var TouchSensor = class extends AbstractPointerSensor {
		constructor(props) {
			super(props, events$2);
		}
		static setup() {
			window.addEventListener(events$2.move.name, noop, {
				capture: false,
				passive: false
			});
			return function teardown() {
				window.removeEventListener(events$2.move.name, noop);
			};
			function noop() {}
		}
	};
	TouchSensor.activators = [{
		eventName: "onTouchStart",
		handler: (_ref, _ref2) => {
			let { nativeEvent: event } = _ref;
			let { onActivation } = _ref2;
			const { touches } = event;
			if (touches.length > 1) return false;
			onActivation?.({ event });
			return true;
		}
	}];
	var AutoScrollActivator;
	(function(AutoScrollActivator) {
		AutoScrollActivator[AutoScrollActivator["Pointer"] = 0] = "Pointer";
		AutoScrollActivator[AutoScrollActivator["DraggableRect"] = 1] = "DraggableRect";
	})(AutoScrollActivator || (AutoScrollActivator = {}));
	var TraversalOrder;
	(function(TraversalOrder) {
		TraversalOrder[TraversalOrder["TreeOrder"] = 0] = "TreeOrder";
		TraversalOrder[TraversalOrder["ReversedTreeOrder"] = 1] = "ReversedTreeOrder";
	})(TraversalOrder || (TraversalOrder = {}));
	function useAutoScroller(_ref) {
		let { acceleration, activator = AutoScrollActivator.Pointer, canScroll, draggingRect, enabled, interval = 5, order = TraversalOrder.TreeOrder, pointerCoordinates, scrollableAncestors, scrollableAncestorRects, delta, threshold } = _ref;
		const scrollIntent = useScrollIntent({
			delta,
			disabled: !enabled
		});
		const [setAutoScrollInterval, clearAutoScrollInterval] = useInterval();
		const scrollSpeed = (0, react.useRef)({
			x: 0,
			y: 0
		});
		const scrollDirection = (0, react.useRef)({
			x: 0,
			y: 0
		});
		const rect = (0, react.useMemo)(() => {
			switch (activator) {
				case AutoScrollActivator.Pointer: return pointerCoordinates ? {
					top: pointerCoordinates.y,
					bottom: pointerCoordinates.y,
					left: pointerCoordinates.x,
					right: pointerCoordinates.x
				} : null;
				case AutoScrollActivator.DraggableRect: return draggingRect;
			}
		}, [
			activator,
			draggingRect,
			pointerCoordinates
		]);
		const scrollContainerRef = (0, react.useRef)(null);
		const autoScroll = (0, react.useCallback)(() => {
			const scrollContainer = scrollContainerRef.current;
			if (!scrollContainer) return;
			const scrollLeft = scrollSpeed.current.x * scrollDirection.current.x;
			const scrollTop = scrollSpeed.current.y * scrollDirection.current.y;
			scrollContainer.scrollBy(scrollLeft, scrollTop);
		}, []);
		const sortedScrollableAncestors = (0, react.useMemo)(() => order === TraversalOrder.TreeOrder ? [...scrollableAncestors].reverse() : scrollableAncestors, [order, scrollableAncestors]);
		(0, react.useEffect)(() => {
			if (!enabled || !scrollableAncestors.length || !rect) {
				clearAutoScrollInterval();
				return;
			}
			for (const scrollContainer of sortedScrollableAncestors) {
				if ((canScroll == null ? void 0 : canScroll(scrollContainer)) === false) continue;
				const index = scrollableAncestors.indexOf(scrollContainer);
				const scrollContainerRect = scrollableAncestorRects[index];
				if (!scrollContainerRect) continue;
				const { direction, speed } = getScrollDirectionAndSpeed(scrollContainer, scrollContainerRect, rect, acceleration, threshold);
				for (const axis of ["x", "y"]) if (!scrollIntent[axis][direction[axis]]) {
					speed[axis] = 0;
					direction[axis] = 0;
				}
				if (speed.x > 0 || speed.y > 0) {
					clearAutoScrollInterval();
					scrollContainerRef.current = scrollContainer;
					setAutoScrollInterval(autoScroll, interval);
					scrollSpeed.current = speed;
					scrollDirection.current = direction;
					return;
				}
			}
			scrollSpeed.current = {
				x: 0,
				y: 0
			};
			scrollDirection.current = {
				x: 0,
				y: 0
			};
			clearAutoScrollInterval();
		}, [
			acceleration,
			autoScroll,
			canScroll,
			clearAutoScrollInterval,
			enabled,
			interval,
			JSON.stringify(rect),
			JSON.stringify(scrollIntent),
			setAutoScrollInterval,
			scrollableAncestors,
			sortedScrollableAncestors,
			scrollableAncestorRects,
			JSON.stringify(threshold)
		]);
	}
	const defaultScrollIntent = {
		x: {
			[Direction.Backward]: false,
			[Direction.Forward]: false
		},
		y: {
			[Direction.Backward]: false,
			[Direction.Forward]: false
		}
	};
	function useScrollIntent(_ref2) {
		let { delta, disabled } = _ref2;
		const previousDelta = usePrevious(delta);
		return useLazyMemo((previousIntent) => {
			if (disabled || !previousDelta || !previousIntent) return defaultScrollIntent;
			const direction = {
				x: Math.sign(delta.x - previousDelta.x),
				y: Math.sign(delta.y - previousDelta.y)
			};
			return {
				x: {
					[Direction.Backward]: previousIntent.x[Direction.Backward] || direction.x === -1,
					[Direction.Forward]: previousIntent.x[Direction.Forward] || direction.x === 1
				},
				y: {
					[Direction.Backward]: previousIntent.y[Direction.Backward] || direction.y === -1,
					[Direction.Forward]: previousIntent.y[Direction.Forward] || direction.y === 1
				}
			};
		}, [
			disabled,
			delta,
			previousDelta
		]);
	}
	function useCachedNode(draggableNodes, id) {
		const draggableNode = id != null ? draggableNodes.get(id) : void 0;
		const node = draggableNode ? draggableNode.node.current : null;
		return useLazyMemo((cachedNode) => {
			var _ref;
			if (id == null) return null;
			return (_ref = node != null ? node : cachedNode) != null ? _ref : null;
		}, [node, id]);
	}
	function useCombineActivators(sensors, getSyntheticHandler) {
		return (0, react.useMemo)(() => sensors.reduce((accumulator, sensor) => {
			const { sensor: Sensor } = sensor;
			const sensorActivators = Sensor.activators.map((activator) => ({
				eventName: activator.eventName,
				handler: getSyntheticHandler(activator.handler, sensor)
			}));
			return [...accumulator, ...sensorActivators];
		}, []), [sensors, getSyntheticHandler]);
	}
	var MeasuringStrategy;
	(function(MeasuringStrategy) {
		MeasuringStrategy[MeasuringStrategy["Always"] = 0] = "Always";
		MeasuringStrategy[MeasuringStrategy["BeforeDragging"] = 1] = "BeforeDragging";
		MeasuringStrategy[MeasuringStrategy["WhileDragging"] = 2] = "WhileDragging";
	})(MeasuringStrategy || (MeasuringStrategy = {}));
	var MeasuringFrequency;
	(function(MeasuringFrequency) {
		MeasuringFrequency["Optimized"] = "optimized";
	})(MeasuringFrequency || (MeasuringFrequency = {}));
	const defaultValue = /*#__PURE__*/ new Map();
	function useDroppableMeasuring(containers, _ref) {
		let { dragging, dependencies, config } = _ref;
		const [queue, setQueue] = (0, react.useState)(null);
		const { frequency, measure, strategy } = config;
		const containersRef = (0, react.useRef)(containers);
		const disabled = isDisabled();
		const disabledRef = useLatestValue(disabled);
		const measureDroppableContainers = (0, react.useCallback)(function(ids) {
			if (ids === void 0) ids = [];
			if (disabledRef.current) return;
			setQueue((value) => {
				if (value === null) return ids;
				return value.concat(ids.filter((id) => !value.includes(id)));
			});
		}, [disabledRef]);
		const timeoutId = (0, react.useRef)(null);
		const droppableRects = useLazyMemo((previousValue) => {
			if (disabled && !dragging) return defaultValue;
			if (!previousValue || previousValue === defaultValue || containersRef.current !== containers || queue != null) {
				const map = /* @__PURE__ */ new Map();
				for (let container of containers) {
					if (!container) continue;
					if (queue && queue.length > 0 && !queue.includes(container.id) && container.rect.current) {
						map.set(container.id, container.rect.current);
						continue;
					}
					const node = container.node.current;
					const rect = node ? new Rect(measure(node), node) : null;
					container.rect.current = rect;
					if (rect) map.set(container.id, rect);
				}
				return map;
			}
			return previousValue;
		}, [
			containers,
			queue,
			dragging,
			disabled,
			measure
		]);
		(0, react.useEffect)(() => {
			containersRef.current = containers;
		}, [containers]);
		(0, react.useEffect)(() => {
			if (disabled) return;
			measureDroppableContainers();
		}, [dragging, disabled]);
		(0, react.useEffect)(() => {
			if (queue && queue.length > 0) setQueue(null);
		}, [JSON.stringify(queue)]);
		(0, react.useEffect)(() => {
			if (disabled || typeof frequency !== "number" || timeoutId.current !== null) return;
			timeoutId.current = setTimeout(() => {
				measureDroppableContainers();
				timeoutId.current = null;
			}, frequency);
		}, [
			frequency,
			disabled,
			measureDroppableContainers,
			...dependencies
		]);
		return {
			droppableRects,
			measureDroppableContainers,
			measuringScheduled: queue != null
		};
		function isDisabled() {
			switch (strategy) {
				case MeasuringStrategy.Always: return false;
				case MeasuringStrategy.BeforeDragging: return dragging;
				default: return !dragging;
			}
		}
	}
	function useInitialValue(value, computeFn) {
		return useLazyMemo((previousValue) => {
			if (!value) return null;
			if (previousValue) return previousValue;
			return typeof computeFn === "function" ? computeFn(value) : value;
		}, [computeFn, value]);
	}
	function useInitialRect(node, measure) {
		return useInitialValue(node, measure);
	}
	/**
	* Returns a new MutationObserver instance.
	* If `MutationObserver` is undefined in the execution environment, returns `undefined`.
	*/
	function useMutationObserver(_ref) {
		let { callback, disabled } = _ref;
		const handleMutations = useEvent(callback);
		const mutationObserver = (0, react.useMemo)(() => {
			if (disabled || typeof window === "undefined" || typeof window.MutationObserver === "undefined") return;
			const { MutationObserver } = window;
			return new MutationObserver(handleMutations);
		}, [handleMutations, disabled]);
		(0, react.useEffect)(() => {
			return () => mutationObserver == null ? void 0 : mutationObserver.disconnect();
		}, [mutationObserver]);
		return mutationObserver;
	}
	/**
	* Returns a new ResizeObserver instance bound to the `onResize` callback.
	* If `ResizeObserver` is undefined in the execution environment, returns `undefined`.
	*/
	function useResizeObserver(_ref) {
		let { callback, disabled } = _ref;
		const handleResize = useEvent(callback);
		const resizeObserver = (0, react.useMemo)(() => {
			if (disabled || typeof window === "undefined" || typeof window.ResizeObserver === "undefined") return;
			const { ResizeObserver } = window;
			return new ResizeObserver(handleResize);
		}, [disabled]);
		(0, react.useEffect)(() => {
			return () => resizeObserver == null ? void 0 : resizeObserver.disconnect();
		}, [resizeObserver]);
		return resizeObserver;
	}
	function defaultMeasure(element) {
		return new Rect(getClientRect(element), element);
	}
	function useRect(element, measure, fallbackRect) {
		if (measure === void 0) measure = defaultMeasure;
		const [rect, setRect] = (0, react.useState)(null);
		function measureRect() {
			setRect((currentRect) => {
				if (!element) return null;
				if (element.isConnected === false) {
					var _ref;
					return (_ref = currentRect != null ? currentRect : fallbackRect) != null ? _ref : null;
				}
				const newRect = measure(element);
				if (JSON.stringify(currentRect) === JSON.stringify(newRect)) return currentRect;
				return newRect;
			});
		}
		const mutationObserver = useMutationObserver({ callback(records) {
			if (!element) return;
			for (const record of records) {
				const { type, target } = record;
				if (type === "childList" && target instanceof HTMLElement && target.contains(element)) {
					measureRect();
					break;
				}
			}
		} });
		const resizeObserver = useResizeObserver({ callback: measureRect });
		useIsomorphicLayoutEffect(() => {
			measureRect();
			if (element) {
				resizeObserver?.observe(element);
				mutationObserver?.observe(document.body, {
					childList: true,
					subtree: true
				});
			} else {
				resizeObserver?.disconnect();
				mutationObserver?.disconnect();
			}
		}, [element]);
		return rect;
	}
	function useRectDelta(rect) {
		return getRectDelta(rect, useInitialValue(rect));
	}
	const defaultValue$1 = [];
	function useScrollableAncestors(node) {
		const previousNode = (0, react.useRef)(node);
		const ancestors = useLazyMemo((previousValue) => {
			if (!node) return defaultValue$1;
			if (previousValue && previousValue !== defaultValue$1 && node && previousNode.current && node.parentNode === previousNode.current.parentNode) return previousValue;
			return getScrollableAncestors(node);
		}, [node]);
		(0, react.useEffect)(() => {
			previousNode.current = node;
		}, [node]);
		return ancestors;
	}
	function useScrollOffsets(elements) {
		const [scrollCoordinates, setScrollCoordinates] = (0, react.useState)(null);
		const prevElements = (0, react.useRef)(elements);
		const handleScroll = (0, react.useCallback)((event) => {
			const scrollingElement = getScrollableElement(event.target);
			if (!scrollingElement) return;
			setScrollCoordinates((scrollCoordinates) => {
				if (!scrollCoordinates) return null;
				scrollCoordinates.set(scrollingElement, getScrollCoordinates(scrollingElement));
				return new Map(scrollCoordinates);
			});
		}, []);
		(0, react.useEffect)(() => {
			const previousElements = prevElements.current;
			if (elements !== previousElements) {
				cleanup(previousElements);
				const entries = elements.map((element) => {
					const scrollableElement = getScrollableElement(element);
					if (scrollableElement) {
						scrollableElement.addEventListener("scroll", handleScroll, { passive: true });
						return [scrollableElement, getScrollCoordinates(scrollableElement)];
					}
					return null;
				}).filter((entry) => entry != null);
				setScrollCoordinates(entries.length ? new Map(entries) : null);
				prevElements.current = elements;
			}
			return () => {
				cleanup(elements);
				cleanup(previousElements);
			};
			function cleanup(elements) {
				elements.forEach((element) => {
					getScrollableElement(element)?.removeEventListener("scroll", handleScroll);
				});
			}
		}, [handleScroll, elements]);
		return (0, react.useMemo)(() => {
			if (elements.length) return scrollCoordinates ? Array.from(scrollCoordinates.values()).reduce((acc, coordinates) => add(acc, coordinates), defaultCoordinates) : getScrollOffsets(elements);
			return defaultCoordinates;
		}, [elements, scrollCoordinates]);
	}
	function useScrollOffsetsDelta(scrollOffsets, dependencies) {
		if (dependencies === void 0) dependencies = [];
		const initialScrollOffsets = (0, react.useRef)(null);
		(0, react.useEffect)(() => {
			initialScrollOffsets.current = null;
		}, dependencies);
		(0, react.useEffect)(() => {
			const hasScrollOffsets = scrollOffsets !== defaultCoordinates;
			if (hasScrollOffsets && !initialScrollOffsets.current) initialScrollOffsets.current = scrollOffsets;
			if (!hasScrollOffsets && initialScrollOffsets.current) initialScrollOffsets.current = null;
		}, [scrollOffsets]);
		return initialScrollOffsets.current ? subtract(scrollOffsets, initialScrollOffsets.current) : defaultCoordinates;
	}
	function useSensorSetup(sensors) {
		(0, react.useEffect)(() => {
			if (!canUseDOM) return;
			const teardownFns = sensors.map((_ref) => {
				let { sensor } = _ref;
				return sensor.setup == null ? void 0 : sensor.setup();
			});
			return () => {
				for (const teardown of teardownFns) teardown?.();
			};
		}, sensors.map((_ref2) => {
			let { sensor } = _ref2;
			return sensor;
		}));
	}
	function useSyntheticListeners(listeners, id) {
		return (0, react.useMemo)(() => {
			return listeners.reduce((acc, _ref) => {
				let { eventName, handler } = _ref;
				acc[eventName] = (event) => {
					handler(event, id);
				};
				return acc;
			}, {});
		}, [listeners, id]);
	}
	function useWindowRect(element) {
		return (0, react.useMemo)(() => element ? getWindowClientRect(element) : null, [element]);
	}
	const defaultValue$2 = [];
	function useRects(elements, measure) {
		if (measure === void 0) measure = getClientRect;
		const [firstElement] = elements;
		const windowRect = useWindowRect(firstElement ? getWindow(firstElement) : null);
		const [rects, setRects] = (0, react.useState)(defaultValue$2);
		function measureRects() {
			setRects(() => {
				if (!elements.length) return defaultValue$2;
				return elements.map((element) => isDocumentScrollingElement(element) ? windowRect : new Rect(measure(element), element));
			});
		}
		const resizeObserver = useResizeObserver({ callback: measureRects });
		useIsomorphicLayoutEffect(() => {
			resizeObserver?.disconnect();
			measureRects();
			elements.forEach((element) => resizeObserver == null ? void 0 : resizeObserver.observe(element));
		}, [elements]);
		return rects;
	}
	function getMeasurableNode(node) {
		if (!node) return null;
		if (node.children.length > 1) return node;
		const firstChild = node.children[0];
		return isHTMLElement(firstChild) ? firstChild : node;
	}
	function useDragOverlayMeasuring(_ref) {
		let { measure } = _ref;
		const [rect, setRect] = (0, react.useState)(null);
		const resizeObserver = useResizeObserver({ callback: (0, react.useCallback)((entries) => {
			for (const { target } of entries) if (isHTMLElement(target)) {
				setRect((rect) => {
					const newRect = measure(target);
					return rect ? {
						...rect,
						width: newRect.width,
						height: newRect.height
					} : newRect;
				});
				break;
			}
		}, [measure]) });
		const handleNodeChange = (0, react.useCallback)((element) => {
			const node = getMeasurableNode(element);
			resizeObserver?.disconnect();
			if (node) resizeObserver?.observe(node);
			setRect(node ? measure(node) : null);
		}, [measure, resizeObserver]);
		const [nodeRef, setRef] = useNodeRef(handleNodeChange);
		return (0, react.useMemo)(() => ({
			nodeRef,
			rect,
			setRef
		}), [
			rect,
			nodeRef,
			setRef
		]);
	}
	const defaultSensors = [{
		sensor: PointerSensor,
		options: {}
	}, {
		sensor: KeyboardSensor,
		options: {}
	}];
	const defaultData = { current: {} };
	const defaultMeasuringConfiguration = {
		draggable: { measure: getTransformAgnosticClientRect },
		droppable: {
			measure: getTransformAgnosticClientRect,
			strategy: MeasuringStrategy.WhileDragging,
			frequency: MeasuringFrequency.Optimized
		},
		dragOverlay: { measure: getClientRect }
	};
	var DroppableContainersMap = class extends Map {
		get(id) {
			var _super$get;
			return id != null ? (_super$get = super.get(id)) != null ? _super$get : void 0 : void 0;
		}
		toArray() {
			return Array.from(this.values());
		}
		getEnabled() {
			return this.toArray().filter((_ref) => {
				let { disabled } = _ref;
				return !disabled;
			});
		}
		getNodeFor(id) {
			var _this$get$node$curren, _this$get;
			return (_this$get$node$curren = (_this$get = this.get(id)) == null ? void 0 : _this$get.node.current) != null ? _this$get$node$curren : void 0;
		}
	};
	const defaultPublicContext = {
		activatorEvent: null,
		active: null,
		activeNode: null,
		activeNodeRect: null,
		collisions: null,
		containerNodeRect: null,
		draggableNodes: /*#__PURE__*/ new Map(),
		droppableRects: /*#__PURE__*/ new Map(),
		droppableContainers: /*#__PURE__*/ new DroppableContainersMap(),
		over: null,
		dragOverlay: {
			nodeRef: { current: null },
			rect: null,
			setRef: noop
		},
		scrollableAncestors: [],
		scrollableAncestorRects: [],
		measuringConfiguration: defaultMeasuringConfiguration,
		measureDroppableContainers: noop,
		windowRect: null,
		measuringScheduled: false
	};
	const defaultInternalContext = {
		activatorEvent: null,
		activators: [],
		active: null,
		activeNodeRect: null,
		ariaDescribedById: { draggable: "" },
		dispatch: noop,
		draggableNodes: /*#__PURE__*/ new Map(),
		over: null,
		measureDroppableContainers: noop
	};
	const InternalContext = /*#__PURE__*/ (0, react.createContext)(defaultInternalContext);
	const PublicContext = /*#__PURE__*/ (0, react.createContext)(defaultPublicContext);
	function getInitialState() {
		return {
			draggable: {
				active: null,
				initialCoordinates: {
					x: 0,
					y: 0
				},
				nodes: /* @__PURE__ */ new Map(),
				translate: {
					x: 0,
					y: 0
				}
			},
			droppable: { containers: new DroppableContainersMap() }
		};
	}
	function reducer(state, action) {
		switch (action.type) {
			case Action.DragStart: return {
				...state,
				draggable: {
					...state.draggable,
					initialCoordinates: action.initialCoordinates,
					active: action.active
				}
			};
			case Action.DragMove:
				if (state.draggable.active == null) return state;
				return {
					...state,
					draggable: {
						...state.draggable,
						translate: {
							x: action.coordinates.x - state.draggable.initialCoordinates.x,
							y: action.coordinates.y - state.draggable.initialCoordinates.y
						}
					}
				};
			case Action.DragEnd:
			case Action.DragCancel: return {
				...state,
				draggable: {
					...state.draggable,
					active: null,
					initialCoordinates: {
						x: 0,
						y: 0
					},
					translate: {
						x: 0,
						y: 0
					}
				}
			};
			case Action.RegisterDroppable: {
				const { element } = action;
				const { id } = element;
				const containers = new DroppableContainersMap(state.droppable.containers);
				containers.set(id, element);
				return {
					...state,
					droppable: {
						...state.droppable,
						containers
					}
				};
			}
			case Action.SetDroppableDisabled: {
				const { id, key, disabled } = action;
				const element = state.droppable.containers.get(id);
				if (!element || key !== element.key) return state;
				const containers = new DroppableContainersMap(state.droppable.containers);
				containers.set(id, {
					...element,
					disabled
				});
				return {
					...state,
					droppable: {
						...state.droppable,
						containers
					}
				};
			}
			case Action.UnregisterDroppable: {
				const { id, key } = action;
				const element = state.droppable.containers.get(id);
				if (!element || key !== element.key) return state;
				const containers = new DroppableContainersMap(state.droppable.containers);
				containers.delete(id);
				return {
					...state,
					droppable: {
						...state.droppable,
						containers
					}
				};
			}
			default: return state;
		}
	}
	function RestoreFocus(_ref) {
		let { disabled } = _ref;
		const { active, activatorEvent, draggableNodes } = (0, react.useContext)(InternalContext);
		const previousActivatorEvent = usePrevious(activatorEvent);
		const previousActiveId = usePrevious(active == null ? void 0 : active.id);
		(0, react.useEffect)(() => {
			if (disabled) return;
			if (!activatorEvent && previousActivatorEvent && previousActiveId != null) {
				if (!isKeyboardEvent(previousActivatorEvent)) return;
				if (document.activeElement === previousActivatorEvent.target) return;
				const draggableNode = draggableNodes.get(previousActiveId);
				if (!draggableNode) return;
				const { activatorNode, node } = draggableNode;
				if (!activatorNode.current && !node.current) return;
				requestAnimationFrame(() => {
					for (const element of [activatorNode.current, node.current]) {
						if (!element) continue;
						const focusableNode = findFirstFocusableNode(element);
						if (focusableNode) {
							focusableNode.focus();
							break;
						}
					}
				});
			}
		}, [
			activatorEvent,
			disabled,
			draggableNodes,
			previousActiveId,
			previousActivatorEvent
		]);
		return null;
	}
	function applyModifiers(modifiers, _ref) {
		let { transform, ...args } = _ref;
		return modifiers != null && modifiers.length ? modifiers.reduce((accumulator, modifier) => {
			return modifier({
				transform: accumulator,
				...args
			});
		}, transform) : transform;
	}
	function useMeasuringConfiguration(config) {
		return (0, react.useMemo)(() => ({
			draggable: {
				...defaultMeasuringConfiguration.draggable,
				...config == null ? void 0 : config.draggable
			},
			droppable: {
				...defaultMeasuringConfiguration.droppable,
				...config == null ? void 0 : config.droppable
			},
			dragOverlay: {
				...defaultMeasuringConfiguration.dragOverlay,
				...config == null ? void 0 : config.dragOverlay
			}
		}), [
			config == null ? void 0 : config.draggable,
			config == null ? void 0 : config.droppable,
			config == null ? void 0 : config.dragOverlay
		]);
	}
	function useLayoutShiftScrollCompensation(_ref) {
		let { activeNode, measure, initialRect, config = true } = _ref;
		const initialized = (0, react.useRef)(false);
		const { x, y } = typeof config === "boolean" ? {
			x: config,
			y: config
		} : config;
		useIsomorphicLayoutEffect(() => {
			if (!x && !y || !activeNode) {
				initialized.current = false;
				return;
			}
			if (initialized.current || !initialRect) return;
			const node = activeNode == null ? void 0 : activeNode.node.current;
			if (!node || node.isConnected === false) return;
			const rectDelta = getRectDelta(measure(node), initialRect);
			if (!x) rectDelta.x = 0;
			if (!y) rectDelta.y = 0;
			initialized.current = true;
			if (Math.abs(rectDelta.x) > 0 || Math.abs(rectDelta.y) > 0) {
				const firstScrollableAncestor = getFirstScrollableAncestor(node);
				if (firstScrollableAncestor) firstScrollableAncestor.scrollBy({
					top: rectDelta.y,
					left: rectDelta.x
				});
			}
		}, [
			activeNode,
			x,
			y,
			initialRect,
			measure
		]);
	}
	const ActiveDraggableContext = /*#__PURE__*/ (0, react.createContext)({
		...defaultCoordinates,
		scaleX: 1,
		scaleY: 1
	});
	var Status;
	(function(Status) {
		Status[Status["Uninitialized"] = 0] = "Uninitialized";
		Status[Status["Initializing"] = 1] = "Initializing";
		Status[Status["Initialized"] = 2] = "Initialized";
	})(Status || (Status = {}));
	const DndContext = /*#__PURE__*/ (0, react.memo)(function DndContext(_ref) {
		var _sensorContext$curren, _dragOverlay$nodeRef$, _dragOverlay$rect, _over$rect;
		let { id, accessibility, autoScroll = true, children, sensors = defaultSensors, collisionDetection = rectIntersection, measuring, modifiers, ...props } = _ref;
		const [state, dispatch] = (0, react.useReducer)(reducer, void 0, getInitialState);
		const [dispatchMonitorEvent, registerMonitorListener] = useDndMonitorProvider();
		const [status, setStatus] = (0, react.useState)(Status.Uninitialized);
		const isInitialized = status === Status.Initialized;
		const { draggable: { active: activeId, nodes: draggableNodes, translate }, droppable: { containers: droppableContainers } } = state;
		const node = activeId != null ? draggableNodes.get(activeId) : null;
		const activeRects = (0, react.useRef)({
			initial: null,
			translated: null
		});
		const active = (0, react.useMemo)(() => {
			var _node$data;
			return activeId != null ? {
				id: activeId,
				data: (_node$data = node == null ? void 0 : node.data) != null ? _node$data : defaultData,
				rect: activeRects
			} : null;
		}, [activeId, node]);
		const activeRef = (0, react.useRef)(null);
		const [activeSensor, setActiveSensor] = (0, react.useState)(null);
		const [activatorEvent, setActivatorEvent] = (0, react.useState)(null);
		const latestProps = useLatestValue(props, Object.values(props));
		const draggableDescribedById = useUniqueId("DndDescribedBy", id);
		const enabledDroppableContainers = (0, react.useMemo)(() => droppableContainers.getEnabled(), [droppableContainers]);
		const measuringConfiguration = useMeasuringConfiguration(measuring);
		const { droppableRects, measureDroppableContainers, measuringScheduled } = useDroppableMeasuring(enabledDroppableContainers, {
			dragging: isInitialized,
			dependencies: [translate.x, translate.y],
			config: measuringConfiguration.droppable
		});
		const activeNode = useCachedNode(draggableNodes, activeId);
		const activationCoordinates = (0, react.useMemo)(() => activatorEvent ? getEventCoordinates(activatorEvent) : null, [activatorEvent]);
		const autoScrollOptions = getAutoScrollerOptions();
		const initialActiveNodeRect = useInitialRect(activeNode, measuringConfiguration.draggable.measure);
		useLayoutShiftScrollCompensation({
			activeNode: activeId != null ? draggableNodes.get(activeId) : null,
			config: autoScrollOptions.layoutShiftCompensation,
			initialRect: initialActiveNodeRect,
			measure: measuringConfiguration.draggable.measure
		});
		const activeNodeRect = useRect(activeNode, measuringConfiguration.draggable.measure, initialActiveNodeRect);
		const containerNodeRect = useRect(activeNode ? activeNode.parentElement : null);
		const sensorContext = (0, react.useRef)({
			activatorEvent: null,
			active: null,
			activeNode,
			collisionRect: null,
			collisions: null,
			droppableRects,
			draggableNodes,
			draggingNode: null,
			draggingNodeRect: null,
			droppableContainers,
			over: null,
			scrollableAncestors: [],
			scrollAdjustedTranslate: null
		});
		const overNode = droppableContainers.getNodeFor((_sensorContext$curren = sensorContext.current.over) == null ? void 0 : _sensorContext$curren.id);
		const dragOverlay = useDragOverlayMeasuring({ measure: measuringConfiguration.dragOverlay.measure });
		const draggingNode = (_dragOverlay$nodeRef$ = dragOverlay.nodeRef.current) != null ? _dragOverlay$nodeRef$ : activeNode;
		const draggingNodeRect = isInitialized ? (_dragOverlay$rect = dragOverlay.rect) != null ? _dragOverlay$rect : activeNodeRect : null;
		const usesDragOverlay = Boolean(dragOverlay.nodeRef.current && dragOverlay.rect);
		const nodeRectDelta = useRectDelta(usesDragOverlay ? null : activeNodeRect);
		const windowRect = useWindowRect(draggingNode ? getWindow(draggingNode) : null);
		const scrollableAncestors = useScrollableAncestors(isInitialized ? overNode != null ? overNode : activeNode : null);
		const scrollableAncestorRects = useRects(scrollableAncestors);
		const modifiedTranslate = applyModifiers(modifiers, {
			transform: {
				x: translate.x - nodeRectDelta.x,
				y: translate.y - nodeRectDelta.y,
				scaleX: 1,
				scaleY: 1
			},
			activatorEvent,
			active,
			activeNodeRect,
			containerNodeRect,
			draggingNodeRect,
			over: sensorContext.current.over,
			overlayNodeRect: dragOverlay.rect,
			scrollableAncestors,
			scrollableAncestorRects,
			windowRect
		});
		const pointerCoordinates = activationCoordinates ? add(activationCoordinates, translate) : null;
		const scrollOffsets = useScrollOffsets(scrollableAncestors);
		const scrollAdjustment = useScrollOffsetsDelta(scrollOffsets);
		const activeNodeScrollDelta = useScrollOffsetsDelta(scrollOffsets, [activeNodeRect]);
		const scrollAdjustedTranslate = add(modifiedTranslate, scrollAdjustment);
		const collisionRect = draggingNodeRect ? getAdjustedRect(draggingNodeRect, modifiedTranslate) : null;
		const collisions = active && collisionRect ? collisionDetection({
			active,
			collisionRect,
			droppableRects,
			droppableContainers: enabledDroppableContainers,
			pointerCoordinates
		}) : null;
		const overId = getFirstCollision(collisions, "id");
		const [over, setOver] = (0, react.useState)(null);
		const transform = adjustScale(usesDragOverlay ? modifiedTranslate : add(modifiedTranslate, activeNodeScrollDelta), (_over$rect = over == null ? void 0 : over.rect) != null ? _over$rect : null, activeNodeRect);
		const activeSensorRef = (0, react.useRef)(null);
		const instantiateSensor = (0, react.useCallback)((event, _ref2) => {
			let { sensor: Sensor, options } = _ref2;
			if (activeRef.current == null) return;
			const activeNode = draggableNodes.get(activeRef.current);
			if (!activeNode) return;
			const activatorEvent = event.nativeEvent;
			const sensorInstance = new Sensor({
				active: activeRef.current,
				activeNode,
				event: activatorEvent,
				options,
				context: sensorContext,
				onAbort(id) {
					if (!draggableNodes.get(id)) return;
					const { onDragAbort } = latestProps.current;
					const event = { id };
					onDragAbort?.(event);
					dispatchMonitorEvent({
						type: "onDragAbort",
						event
					});
				},
				onPending(id, constraint, initialCoordinates, offset) {
					if (!draggableNodes.get(id)) return;
					const { onDragPending } = latestProps.current;
					const event = {
						id,
						constraint,
						initialCoordinates,
						offset
					};
					onDragPending?.(event);
					dispatchMonitorEvent({
						type: "onDragPending",
						event
					});
				},
				onStart(initialCoordinates) {
					const id = activeRef.current;
					if (id == null) return;
					const draggableNode = draggableNodes.get(id);
					if (!draggableNode) return;
					const { onDragStart } = latestProps.current;
					const event = {
						activatorEvent,
						active: {
							id,
							data: draggableNode.data,
							rect: activeRects
						}
					};
					(0, react_dom.unstable_batchedUpdates)(() => {
						onDragStart?.(event);
						setStatus(Status.Initializing);
						dispatch({
							type: Action.DragStart,
							initialCoordinates,
							active: id
						});
						dispatchMonitorEvent({
							type: "onDragStart",
							event
						});
						setActiveSensor(activeSensorRef.current);
						setActivatorEvent(activatorEvent);
					});
				},
				onMove(coordinates) {
					dispatch({
						type: Action.DragMove,
						coordinates
					});
				},
				onEnd: createHandler(Action.DragEnd),
				onCancel: createHandler(Action.DragCancel)
			});
			activeSensorRef.current = sensorInstance;
			function createHandler(type) {
				return async function handler() {
					const { active, collisions, over, scrollAdjustedTranslate } = sensorContext.current;
					let event = null;
					if (active && scrollAdjustedTranslate) {
						const { cancelDrop } = latestProps.current;
						event = {
							activatorEvent,
							active,
							collisions,
							delta: scrollAdjustedTranslate,
							over
						};
						if (type === Action.DragEnd && typeof cancelDrop === "function") {
							if (await Promise.resolve(cancelDrop(event))) type = Action.DragCancel;
						}
					}
					activeRef.current = null;
					(0, react_dom.unstable_batchedUpdates)(() => {
						dispatch({ type });
						setStatus(Status.Uninitialized);
						setOver(null);
						setActiveSensor(null);
						setActivatorEvent(null);
						activeSensorRef.current = null;
						const eventName = type === Action.DragEnd ? "onDragEnd" : "onDragCancel";
						if (event) {
							(0, latestProps.current[eventName])?.(event);
							dispatchMonitorEvent({
								type: eventName,
								event
							});
						}
					});
				};
			}
		}, [draggableNodes]);
		const activators = useCombineActivators(sensors, (0, react.useCallback)((handler, sensor) => {
			return (event, active) => {
				const nativeEvent = event.nativeEvent;
				const activeDraggableNode = draggableNodes.get(active);
				if (activeRef.current !== null || !activeDraggableNode || nativeEvent.dndKit || nativeEvent.defaultPrevented) return;
				const activationContext = { active: activeDraggableNode };
				if (handler(event, sensor.options, activationContext) === true) {
					nativeEvent.dndKit = { capturedBy: sensor.sensor };
					activeRef.current = active;
					instantiateSensor(event, sensor);
				}
			};
		}, [draggableNodes, instantiateSensor]));
		useSensorSetup(sensors);
		useIsomorphicLayoutEffect(() => {
			if (activeNodeRect && status === Status.Initializing) setStatus(Status.Initialized);
		}, [activeNodeRect, status]);
		(0, react.useEffect)(() => {
			const { onDragMove } = latestProps.current;
			const { active, activatorEvent, collisions, over } = sensorContext.current;
			if (!active || !activatorEvent) return;
			const event = {
				active,
				activatorEvent,
				collisions,
				delta: {
					x: scrollAdjustedTranslate.x,
					y: scrollAdjustedTranslate.y
				},
				over
			};
			(0, react_dom.unstable_batchedUpdates)(() => {
				onDragMove?.(event);
				dispatchMonitorEvent({
					type: "onDragMove",
					event
				});
			});
		}, [scrollAdjustedTranslate.x, scrollAdjustedTranslate.y]);
		(0, react.useEffect)(() => {
			const { active, activatorEvent, collisions, droppableContainers, scrollAdjustedTranslate } = sensorContext.current;
			if (!active || activeRef.current == null || !activatorEvent || !scrollAdjustedTranslate) return;
			const { onDragOver } = latestProps.current;
			const overContainer = droppableContainers.get(overId);
			const over = overContainer && overContainer.rect.current ? {
				id: overContainer.id,
				rect: overContainer.rect.current,
				data: overContainer.data,
				disabled: overContainer.disabled
			} : null;
			const event = {
				active,
				activatorEvent,
				collisions,
				delta: {
					x: scrollAdjustedTranslate.x,
					y: scrollAdjustedTranslate.y
				},
				over
			};
			(0, react_dom.unstable_batchedUpdates)(() => {
				setOver(over);
				onDragOver?.(event);
				dispatchMonitorEvent({
					type: "onDragOver",
					event
				});
			});
		}, [overId]);
		useIsomorphicLayoutEffect(() => {
			sensorContext.current = {
				activatorEvent,
				active,
				activeNode,
				collisionRect,
				collisions,
				droppableRects,
				draggableNodes,
				draggingNode,
				draggingNodeRect,
				droppableContainers,
				over,
				scrollableAncestors,
				scrollAdjustedTranslate
			};
			activeRects.current = {
				initial: draggingNodeRect,
				translated: collisionRect
			};
		}, [
			active,
			activeNode,
			collisions,
			collisionRect,
			draggableNodes,
			draggingNode,
			draggingNodeRect,
			droppableRects,
			droppableContainers,
			over,
			scrollableAncestors,
			scrollAdjustedTranslate
		]);
		useAutoScroller({
			...autoScrollOptions,
			delta: translate,
			draggingRect: collisionRect,
			pointerCoordinates,
			scrollableAncestors,
			scrollableAncestorRects
		});
		const publicContext = (0, react.useMemo)(() => {
			return {
				active,
				activeNode,
				activeNodeRect,
				activatorEvent,
				collisions,
				containerNodeRect,
				dragOverlay,
				draggableNodes,
				droppableContainers,
				droppableRects,
				over,
				measureDroppableContainers,
				scrollableAncestors,
				scrollableAncestorRects,
				measuringConfiguration,
				measuringScheduled,
				windowRect
			};
		}, [
			active,
			activeNode,
			activeNodeRect,
			activatorEvent,
			collisions,
			containerNodeRect,
			dragOverlay,
			draggableNodes,
			droppableContainers,
			droppableRects,
			over,
			measureDroppableContainers,
			scrollableAncestors,
			scrollableAncestorRects,
			measuringConfiguration,
			measuringScheduled,
			windowRect
		]);
		const internalContext = (0, react.useMemo)(() => {
			return {
				activatorEvent,
				activators,
				active,
				activeNodeRect,
				ariaDescribedById: { draggable: draggableDescribedById },
				dispatch,
				draggableNodes,
				over,
				measureDroppableContainers
			};
		}, [
			activatorEvent,
			activators,
			active,
			activeNodeRect,
			dispatch,
			draggableDescribedById,
			draggableNodes,
			over,
			measureDroppableContainers
		]);
		return react.default.createElement(DndMonitorContext.Provider, { value: registerMonitorListener }, react.default.createElement(InternalContext.Provider, { value: internalContext }, react.default.createElement(PublicContext.Provider, { value: publicContext }, react.default.createElement(ActiveDraggableContext.Provider, { value: transform }, children)), react.default.createElement(RestoreFocus, { disabled: (accessibility == null ? void 0 : accessibility.restoreFocus) === false })), react.default.createElement(Accessibility, {
			...accessibility,
			hiddenTextDescribedById: draggableDescribedById
		}));
		function getAutoScrollerOptions() {
			const activeSensorDisablesAutoscroll = (activeSensor == null ? void 0 : activeSensor.autoScrollEnabled) === false;
			const autoScrollGloballyDisabled = typeof autoScroll === "object" ? autoScroll.enabled === false : autoScroll === false;
			const enabled = isInitialized && !activeSensorDisablesAutoscroll && !autoScrollGloballyDisabled;
			if (typeof autoScroll === "object") return {
				...autoScroll,
				enabled
			};
			return { enabled };
		}
	});
	const NullContext = /*#__PURE__*/ (0, react.createContext)(null);
	const defaultRole = "button";
	const ID_PREFIX = "Draggable";
	function useDraggable(_ref) {
		let { id, data, disabled = false, attributes } = _ref;
		const key = useUniqueId(ID_PREFIX);
		const { activators, activatorEvent, active, activeNodeRect, ariaDescribedById, draggableNodes, over } = (0, react.useContext)(InternalContext);
		const { role = defaultRole, roleDescription = "draggable", tabIndex = 0 } = attributes != null ? attributes : {};
		const isDragging = (active == null ? void 0 : active.id) === id;
		const transform = (0, react.useContext)(isDragging ? ActiveDraggableContext : NullContext);
		const [node, setNodeRef] = useNodeRef();
		const [activatorNode, setActivatorNodeRef] = useNodeRef();
		const listeners = useSyntheticListeners(activators, id);
		const dataRef = useLatestValue(data);
		useIsomorphicLayoutEffect(() => {
			draggableNodes.set(id, {
				id,
				key,
				node,
				activatorNode,
				data: dataRef
			});
			return () => {
				const node = draggableNodes.get(id);
				if (node && node.key === key) draggableNodes.delete(id);
			};
		}, [draggableNodes, id]);
		return {
			active,
			activatorEvent,
			activeNodeRect,
			attributes: (0, react.useMemo)(() => ({
				role,
				tabIndex,
				"aria-disabled": disabled,
				"aria-pressed": isDragging && role === defaultRole ? true : void 0,
				"aria-roledescription": roleDescription,
				"aria-describedby": ariaDescribedById.draggable
			}), [
				disabled,
				role,
				tabIndex,
				isDragging,
				roleDescription,
				ariaDescribedById.draggable
			]),
			isDragging,
			listeners: disabled ? void 0 : listeners,
			node,
			over,
			setNodeRef,
			setActivatorNodeRef,
			transform
		};
	}
	function useDndContext() {
		return (0, react.useContext)(PublicContext);
	}
	function AnimationManager(_ref) {
		let { animation, children } = _ref;
		const [clonedChildren, setClonedChildren] = (0, react.useState)(null);
		const [element, setElement] = (0, react.useState)(null);
		const previousChildren = usePrevious(children);
		if (!children && !clonedChildren && previousChildren) setClonedChildren(previousChildren);
		useIsomorphicLayoutEffect(() => {
			if (!element) return;
			const key = clonedChildren == null ? void 0 : clonedChildren.key;
			const id = clonedChildren == null ? void 0 : clonedChildren.props.id;
			if (key == null || id == null) {
				setClonedChildren(null);
				return;
			}
			Promise.resolve(animation(id, element)).then(() => {
				setClonedChildren(null);
			});
		}, [
			animation,
			clonedChildren,
			element
		]);
		return react.default.createElement(react.default.Fragment, null, children, clonedChildren ? (0, react.cloneElement)(clonedChildren, { ref: setElement }) : null);
	}
	const defaultTransform = {
		x: 0,
		y: 0,
		scaleX: 1,
		scaleY: 1
	};
	function NullifiedContextProvider(_ref) {
		let { children } = _ref;
		return react.default.createElement(InternalContext.Provider, { value: defaultInternalContext }, react.default.createElement(ActiveDraggableContext.Provider, { value: defaultTransform }, children));
	}
	const baseStyles = {
		position: "fixed",
		touchAction: "none"
	};
	const defaultTransition = (activatorEvent) => {
		return isKeyboardEvent(activatorEvent) ? "transform 250ms ease" : void 0;
	};
	const PositionedOverlay = /*#__PURE__*/ (0, react.forwardRef)((_ref, ref) => {
		let { as, activatorEvent, adjustScale, children, className, rect, style, transform, transition = defaultTransition } = _ref;
		if (!rect) return null;
		const scaleAdjustedTransform = adjustScale ? transform : {
			...transform,
			scaleX: 1,
			scaleY: 1
		};
		const styles = {
			...baseStyles,
			width: rect.width,
			height: rect.height,
			top: rect.top,
			left: rect.left,
			transform: CSS.Transform.toString(scaleAdjustedTransform),
			transformOrigin: adjustScale && activatorEvent ? getRelativeTransformOrigin(activatorEvent, rect) : void 0,
			transition: typeof transition === "function" ? transition(activatorEvent) : transition,
			...style
		};
		return react.default.createElement(as, {
			className,
			style: styles,
			ref
		}, children);
	});
	const defaultDropAnimationSideEffects = (options) => (_ref) => {
		let { active, dragOverlay } = _ref;
		const originalStyles = {};
		const { styles, className } = options;
		if (styles != null && styles.active) for (const [key, value] of Object.entries(styles.active)) {
			if (value === void 0) continue;
			originalStyles[key] = active.node.style.getPropertyValue(key);
			active.node.style.setProperty(key, value);
		}
		if (styles != null && styles.dragOverlay) for (const [key, value] of Object.entries(styles.dragOverlay)) {
			if (value === void 0) continue;
			dragOverlay.node.style.setProperty(key, value);
		}
		if (className != null && className.active) active.node.classList.add(className.active);
		if (className != null && className.dragOverlay) dragOverlay.node.classList.add(className.dragOverlay);
		return function cleanup() {
			for (const [key, value] of Object.entries(originalStyles)) active.node.style.setProperty(key, value);
			if (className != null && className.active) active.node.classList.remove(className.active);
		};
	};
	const defaultKeyframeResolver = (_ref2) => {
		let { transform: { initial, final } } = _ref2;
		return [{ transform: CSS.Transform.toString(initial) }, { transform: CSS.Transform.toString(final) }];
	};
	const defaultDropAnimationConfiguration = {
		duration: 250,
		easing: "ease",
		keyframes: defaultKeyframeResolver,
		sideEffects: /*#__PURE__*/ defaultDropAnimationSideEffects({ styles: { active: { opacity: "0" } } })
	};
	function useDropAnimation(_ref3) {
		let { config, draggableNodes, droppableContainers, measuringConfiguration } = _ref3;
		return useEvent((id, node) => {
			if (config === null) return;
			const activeDraggable = draggableNodes.get(id);
			if (!activeDraggable) return;
			const activeNode = activeDraggable.node.current;
			if (!activeNode) return;
			const measurableNode = getMeasurableNode(node);
			if (!measurableNode) return;
			const { transform } = getWindow(node).getComputedStyle(node);
			const parsedTransform = parseTransform(transform);
			if (!parsedTransform) return;
			const animation = typeof config === "function" ? config : createDefaultDropAnimation(config);
			scrollIntoViewIfNeeded(activeNode, measuringConfiguration.draggable.measure);
			return animation({
				active: {
					id,
					data: activeDraggable.data,
					node: activeNode,
					rect: measuringConfiguration.draggable.measure(activeNode)
				},
				draggableNodes,
				dragOverlay: {
					node,
					rect: measuringConfiguration.dragOverlay.measure(measurableNode)
				},
				droppableContainers,
				measuringConfiguration,
				transform: parsedTransform
			});
		});
	}
	function createDefaultDropAnimation(options) {
		const { duration, easing, sideEffects, keyframes } = {
			...defaultDropAnimationConfiguration,
			...options
		};
		return (_ref4) => {
			let { active, dragOverlay, transform, ...rest } = _ref4;
			if (!duration) return;
			const delta = {
				x: dragOverlay.rect.left - active.rect.left,
				y: dragOverlay.rect.top - active.rect.top
			};
			const scale = {
				scaleX: transform.scaleX !== 1 ? active.rect.width * transform.scaleX / dragOverlay.rect.width : 1,
				scaleY: transform.scaleY !== 1 ? active.rect.height * transform.scaleY / dragOverlay.rect.height : 1
			};
			const finalTransform = {
				x: transform.x - delta.x,
				y: transform.y - delta.y,
				...scale
			};
			const animationKeyframes = keyframes({
				...rest,
				active,
				dragOverlay,
				transform: {
					initial: transform,
					final: finalTransform
				}
			});
			const [firstKeyframe] = animationKeyframes;
			const lastKeyframe = animationKeyframes[animationKeyframes.length - 1];
			if (JSON.stringify(firstKeyframe) === JSON.stringify(lastKeyframe)) return;
			const cleanup = sideEffects == null ? void 0 : sideEffects({
				active,
				dragOverlay,
				...rest
			});
			const animation = dragOverlay.node.animate(animationKeyframes, {
				duration,
				easing,
				fill: "forwards"
			});
			return new Promise((resolve) => {
				animation.onfinish = () => {
					cleanup?.();
					resolve();
				};
			});
		};
	}
	let key = 0;
	function useKey(id) {
		return (0, react.useMemo)(() => {
			if (id == null) return;
			key++;
			return key;
		}, [id]);
	}
	const DragOverlay = /*#__PURE__*/ react.default.memo((_ref) => {
		let { adjustScale = false, children, dropAnimation: dropAnimationConfig, style, transition, modifiers, wrapperElement = "div", className, zIndex = 999 } = _ref;
		const { activatorEvent, active, activeNodeRect, containerNodeRect, draggableNodes, droppableContainers, dragOverlay, over, measuringConfiguration, scrollableAncestors, scrollableAncestorRects, windowRect } = useDndContext();
		const transform = (0, react.useContext)(ActiveDraggableContext);
		const key = useKey(active == null ? void 0 : active.id);
		const modifiedTransform = applyModifiers(modifiers, {
			activatorEvent,
			active,
			activeNodeRect,
			containerNodeRect,
			draggingNodeRect: dragOverlay.rect,
			over,
			overlayNodeRect: dragOverlay.rect,
			scrollableAncestors,
			scrollableAncestorRects,
			transform,
			windowRect
		});
		const initialRect = useInitialValue(activeNodeRect);
		const dropAnimation = useDropAnimation({
			config: dropAnimationConfig,
			draggableNodes,
			droppableContainers,
			measuringConfiguration
		});
		const ref = initialRect ? dragOverlay.setRef : void 0;
		return react.default.createElement(NullifiedContextProvider, null, react.default.createElement(AnimationManager, { animation: dropAnimation }, active && key ? react.default.createElement(PositionedOverlay, {
			key,
			id: active.id,
			ref,
			as: wrapperElement,
			activatorEvent,
			adjustScale,
			className,
			transition,
			rect: initialRect,
			style: {
				zIndex,
				...style
			},
			transform: modifiedTransform
		}, children) : null));
	});

// src/swimlanes.ts
	const SWIMLANES = [
		"none",
		"module",
		"priority",
		"label"
	];
	function swimlanesOf(by, modules, labels) {
		switch (by) {
			case "none": return [];
			case "priority": return PRIORITIES.map((priority) => ({
				key: priority,
				has: (task) => task.priority === priority,
				take: () => ({ priority })
			}));
			case "module": {
				const known = new Set(modules.map(({ id }) => id));
				return [...modules.map(({ id }) => ({
					key: id,
					has: (task) => task.module === id,
					take: () => ({ module: id })
				})), {
					key: "",
					has: ({ module }) => !module || !known.has(module),
					take: () => ({ module: void 0 })
				}];
			}
			case "label": {
				const known = new Set(labels.map(({ id }) => id));
				return [...labels.map(({ id }) => ({
					key: id,
					has: (task) => task.labels.includes(id),
					take: (task, from) => ({ labels: [...task.labels.filter((one) => one !== from.key && one !== id), id] })
				})), {
					key: "",
					has: (task) => !task.labels.some((id) => known.has(id)),
					take: () => ({ labels: [] })
				}];
			}
		}
	}

// src/ui/icons.tsx
/** Tabler's icons (MIT License, Copyright (c) Paweł Kuna), and two of our own:
	* the half-filled circle of work in progress and the bars of a priority. */
	const GRID = "M4 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM14 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM4 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM14 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z";
	const PATHS = {
		alert: "M3 12a9 9 0 1 0 18 0a9 9 0 0 0 -18 0M12 8v4M12 16h.01",
		archive: "M3 6a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2 -2v-10M10 12h4",
		arrow: "M5 12h14M5 12l6 6M5 12l6 -6",
		back: "M15 6l-6 6l6 6",
		bug: "M9 9v-1a3 3 0 0 1 6 0v1M8 9h8a6 6 0 0 1 1 3v3a5 5 0 0 1 -10 0v-3a6 6 0 0 1 1 -3M3 13h4M17 13h4M12 20v-6M4 19l3.35 -2M20 19l-3.35 -2M4 7l3.75 2.4M20 7l-3.75 2.4",
		calendar: "M4 7a2 2 0 0 1 2 -2h12a2 2 0 0 1 2 2v12a2 2 0 0 1 -2 2h-12a2 2 0 0 1 -2 -2zM16 3v4M8 3v4M4 11h16",
		caret: "M6 9l6 6l6 -6",
		chart: "M3 13a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v6a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM15 9a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v10a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM9 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v14a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM4 20h14",
		chat: "M3 20l1.3 -3.9c-2.324 -3.437 -1.426 -7.872 2.1 -10.374c3.526 -2.501 8.59 -2.296 11.845 .48c3.255 2.777 3.695 7.266 1.029 10.501c-2.666 3.235 -7.615 4.215 -11.574 2.293l-4.7 1",
		check: "M5 12l5 5l10 -10",
		completed: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M9 12l2 2l4 -4",
		display: "M12 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 6h8M16 6h4M6 12a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 12h2M10 12h10M15 18a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 18h11M19 18h1",
		copy: "M7 9.667a2.667 2.667 0 0 1 2.667 -2.667h8.666a2.667 2.667 0 0 1 2.667 2.667v8.666a2.667 2.667 0 0 1 -2.667 2.667h-8.666a2.667 2.667 0 0 1 -2.667 -2.667zM4.012 16.737a2.005 2.005 0 0 1 -1.012 -1.737v-10c0 -1.1 .9 -2 2 -2h10c.75 0 1.158 .385 1.5 1",
		details: "M13 5h8M13 9h5M13 15h8M13 19h5M3 5a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1zM3 15a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v4a1 1 0 0 1 -1 1h-4a1 1 0 0 1 -1 -1z",
		dots: "M4 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M11 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M18 12a1 1 0 1 0 2 0a1 1 0 1 0 -2 0",
		feature: "M12 3l1.9 5.8a2 2 0 0 0 1.3 1.3l5.8 1.9l-5.8 1.9a2 2 0 0 0 -1.3 1.3l-1.9 5.8l-1.9 -5.8a2 2 0 0 0 -1.3 -1.3l-5.8 -1.9l5.8 -1.9a2 2 0 0 0 1.3 -1.3z",
		filter: "M4 6h16M6 12h12M9 18h6",
		forward: "M9 6l6 6l-6 6",
		hand: "M8 13v-7.5a1.5 1.5 0 0 1 3 0v6.5M11 5.5v-2a1.5 1.5 0 1 1 3 0v8.5M14 5.5a1.5 1.5 0 0 1 3 0v6.5M17 7.5a1.5 1.5 0 0 1 3 0v8.5a6 6 0 0 1 -6 6h-2h.208a6 6 0 0 1 -5.012 -2.7a69.74 69.74 0 0 1 -.196 -.3c-.312 -.479 -1.407 -2.388 -3.286 -5.728a1.5 1.5 0 0 1 .536 -2.022a1.867 1.867 0 0 1 2.28 .28l1.47 1.47",
		hourglass: "M6.5 7h11M6.5 17h11M6 20v-2a6 6 0 1 1 12 0v2a1 1 0 0 1 -1 1h-10a1 1 0 0 1 -1 -1zM6 4v2a6 6 0 1 0 12 0v-2a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1z",
		history: "M12 8v4l2 2M3.05 11a9 9 0 1 1 .5 4m-.5 5v-5h5",
		improvement: "M16 12l-4 -4l-4 4M12 16v-8M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2z",
		kanban: "M3 7a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v10a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2zM9 5v14M15 5v14",
		lane: "M8.56 3.69a9 9 0 0 0 -2.92 1.95M3.69 8.56a9 9 0 0 0 -.69 3.44M3.69 15.44a9 9 0 0 0 1.95 2.92M8.56 20.31a9 9 0 0 0 3.44 .69M15.44 20.31a9 9 0 0 0 2.92 -1.95M20.31 15.44a9 9 0 0 0 .69 -3.44M20.31 8.56a9 9 0 0 0 -1.95 -2.92M15.44 3.69a9 9 0 0 0 -3.44 -.69",
		link: "M9 15l6 -6M11 6l.463 -.536a5 5 0 0 1 7.071 7.072l-.534 .464M13 18l-.397 .534a5.068 5.068 0 0 1 -7.127 0a4.972 4.972 0 0 1 0 -7.071l.524 -.463",
		list: "M9 6h11M9 12h11M9 18h11M5 6v.01M5 12v.01M5 18v.01",
		lock: "M5 13a2 2 0 0 1 2 -2h10a2 2 0 0 1 2 2v6a2 2 0 0 1 -2 2h-10a2 2 0 0 1 -2 -2zM8 11v-4a4 4 0 1 1 8 0v4",
		module: "M12 3l8 4.5v9l-8 4.5l-8 -4.5v-9zM12 12l8 -4.5M12 12v9M12 12l-8 -4.5",
		none: "M3 12a9 9 0 1 0 18 0a9 9 0 1 0 -18 0M5.7 5.7l12.6 12.6",
		overview: GRID,
		pencil: "M4 20h4l10.5 -10.5a2.828 2.828 0 1 0 -4 -4l-10.5 10.5v4M13.5 6.5l4 4",
		plus: "M12 5v14M5 12h14",
		restore: "M9 14l-4 -4l4 -4M5 10h11a4 4 0 1 1 0 8h-1",
		search: "M3 10a7 7 0 1 0 14 0a7 7 0 1 0 -14 0M21 21l-6 -6",
		tag: "M6.5 7.5a1 1 0 1 0 2 0a1 1 0 1 0 -2 0M3 6v5.172a2 2 0 0 0 .586 1.414l7.71 7.71a2.41 2.41 0 0 0 3.408 0l5.592 -5.592a2.41 2.41 0 0 0 0 -3.408l-7.71 -7.71a2 2 0 0 0 -1.414 -.586h-5.172a3 3 0 0 0 -3 3",
		task: "M3 5a2 2 0 0 1 2 -2h14a2 2 0 0 1 2 2v14a2 2 0 0 1 -2 2h-14a2 2 0 0 1 -2 -2zM9 12l2 2l4 -4",
		trash: "M4 7h16M10 11v6M14 11v6M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2 -2l1 -12M9 7v-3a1 1 0 0 1 1 -1h4a1 1 0 0 1 1 1v3",
		type: GRID,
		user: "M8 7a4 4 0 1 0 8 0a4 4 0 0 0 -8 0M6 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2",
		users: "M5 7a4 4 0 1 0 8 0a4 4 0 1 0 -8 0M3 21v-2a4 4 0 0 1 4 -4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0 -3 -3.85",
		x: "M18 6l-12 12M6 6l12 12"
	};
	const DONE = "M17 3.34a10 10 0 1 1 -14.995 8.984l-.005 -.324l.005 -.324a10 10 0 0 1 14.995 -8.336zm-1.293 5.953a1 1 0 0 0 -1.32 -.083l-.094 .083l-3.293 3.292l-1.293 -1.292l-.094 -.083a1 1 0 0 0 -1.403 1.403l.083 .094l2 2l.094 .083a1 1 0 0 0 1.226 0l.094 -.083l4 -4l.083 -.094a1 1 0 0 0 -.083 -1.32z";
	const URGENT = "M19 2a3 3 0 0 1 2.995 2.824l.005 .176v14a3 3 0 0 1 -2.824 2.995l-.176 .005h-14a3 3 0 0 1 -2.995 -2.824l-.005 -.176v-14a3 3 0 0 1 2.824 -2.995l.176 -.005h14zm-6.99 13l-.127 .007a1 1 0 0 0 0 1.986l.117 .007l.127 -.007a1 1 0 0 0 0 -1.986l-.117 -.007zm-.01 -8a1 1 0 0 0 -.993 .883l-.007 .117v4l.007 .117a1 1 0 0 0 1.986 0l.007 -.117v-4l-.007 -.117a1 1 0 0 0 -.993 -.883z";
	const Svg = ({ children, filled, size = 16 }) => /* @__PURE__ */ react$1.createElement("svg", {
		"aria-hidden": "true",
		className: "cht-icon",
		fill: filled ? "currentColor" : "none",
		height: size,
		stroke: filled ? "none" : "currentColor",
		strokeLinecap: "round",
		strokeLinejoin: "round",
		strokeWidth: "2",
		viewBox: "0 0 24 24",
		width: size
	}, children);
	const Icon = ({ name, size }) => /* @__PURE__ */ react$1.createElement(Svg, { size }, /* @__PURE__ */ react$1.createElement("path", { d: PATHS[name] }));
	const LANE_TYPE_NAME = {
		backlog: "Backlog",
		todo: "To do",
		doing: "In progress",
		done: "Done",
		canceled: "Canceled"
	};
	const LaneMark = ({ size, type }) => /* @__PURE__ */ react$1.createElement("span", {
		className: "cht-mark",
		"data-lane-type": type
	}, type === "done" ? /* @__PURE__ */ react$1.createElement(Svg, {
		filled: true,
		size
	}, /* @__PURE__ */ react$1.createElement("path", { d: DONE })) : /* @__PURE__ */ react$1.createElement(Svg, { size }, type === "backlog" ? /* @__PURE__ */ react$1.createElement("path", { d: PATHS.lane }) : /* @__PURE__ */ react$1.createElement("circle", {
		cx: "12",
		cy: "12",
		r: "9"
	}), type === "doing" ? /* @__PURE__ */ react$1.createElement("path", {
		d: "M12 3a9 9 0 0 0 0 18z",
		fill: "currentColor"
	}) : null, type === "canceled" ? /* @__PURE__ */ react$1.createElement("path", { d: "M9 9l6 6M15 9l-6 6" }) : null));
	const KIND_NAME = {
		task: "Task",
		bug: "Bug",
		feature: "Feature",
		improvement: "Improvement"
	};
	const KindMark = ({ kind, size }) => /* @__PURE__ */ react$1.createElement("span", {
		"aria-label": KIND_NAME[kind],
		className: "cht-mark",
		"data-kind": kind,
		role: "img"
	}, /* @__PURE__ */ react$1.createElement(Icon, {
		name: kind,
		...size ? { size } : {}
	}));
	/** As a card's head shows it, on a tile of its colour. */
	const KindTile = ({ kind }) => /* @__PURE__ */ react$1.createElement("span", {
		"aria-label": KIND_NAME[kind],
		className: "cht-tile",
		"data-kind": kind,
		role: "img"
	}, /* @__PURE__ */ react$1.createElement(Icon, {
		name: kind,
		size: 14
	}));
	const PRIORITY_NAME = {
		urgent: "Urgent",
		high: "High",
		medium: "Medium",
		low: "Low",
		none: "No priority"
	};
	const BARS = {
		none: 0,
		low: 2,
		medium: 3,
		high: 4
	};
	const PriorityBars = ({ priority, size = 16 }) => /* @__PURE__ */ react$1.createElement("svg", {
		"aria-hidden": "true",
		className: "cht-icon",
		height: size,
		viewBox: "0 0 16 16",
		width: size
	}, [
		0,
		1,
		2,
		3
	].map((bar) => /* @__PURE__ */ react$1.createElement("rect", {
		fill: "currentColor",
		height: 4 + bar * 2.7,
		key: bar,
		opacity: bar < BARS[priority] ? 1 : .28,
		rx: "1",
		width: "2.6",
		x: 1 + bar * 3.8,
		y: 10.05 - bar * 2.7
	})));
	const PriorityMark = ({ priority, size = 16 }) => /* @__PURE__ */ react$1.createElement("span", {
		"aria-label": PRIORITY_NAME[priority],
		className: "cht-mark",
		"data-priority": priority,
		role: "img"
	}, priority === "urgent" ? /* @__PURE__ */ react$1.createElement(Svg, {
		filled: true,
		size
	}, /* @__PURE__ */ react$1.createElement("path", { d: URGENT })) : /* @__PURE__ */ react$1.createElement(PriorityBars, {
		priority,
		size
	}));

// src/ui/styles.css
	var styles_default = "/* Colours of our own in the app's light and dark; the rest follows its theme. */\n.cht {\n  --cht-blue: light-dark(#2f74e6, #61afef);\n  --cht-green: light-dark(#3f9142, #98c379);\n  --cht-yellow: light-dark(#b88600, #e5c07b);\n  --cht-red: light-dark(#d93a3f, #e06c75);\n  --cht-teal: light-dark(#0b8f94, #4fbdba);\n  --cht-purple: light-dark(#9b3fc0, #c678dd);\n  --cht-orange: light-dark(#d2691e, #e0905a);\n  --cht-pink: light-dark(#d6388f, #f17fb5);\n  --cht-indigo: light-dark(#5a50d8, #8b93f8);\n  --cht-gray: light-dark(#7b7e87, #9198a4);\n  --cht-accent: var(--affordance-accent-prominent, #527ff3);\n  --cht-panel: var(--surface-panel, Canvas);\n  --cht-line: color-mix(in srgb, var(--text-standard) 13%, transparent);\n  --cht-hover: color-mix(in srgb, var(--text-standard) 8%, transparent);\n  --cht-lane: light-dark(\n    #f1f1f1,\n    color-mix(in srgb, black 16%, var(--cht-panel))\n  );\n  --cht-card: light-dark(\n    #fff,\n    color-mix(in srgb, var(--text-standard) 6%, var(--cht-panel))\n  );\n  --cht-fill: var(--interaction-fill, var(--cht-hover));\n  --cht-fill-hover: var(--interaction-hover, var(--cht-line));\n  --cht-radius: var(--radius-control, 0.625rem);\n  --cht-menu: light-dark(\n    #fff,\n    color-mix(in srgb, var(--text-standard) 9%, var(--cht-panel))\n  );\n  color: var(--text-standard);\n  font-size: 0.875rem;\n}\n.cht * {\n  box-sizing: border-box;\n}\n.cht [data-color=\"blue\"] {\n  --tint: var(--cht-blue);\n}\n.cht [data-color=\"green\"] {\n  --tint: var(--cht-green);\n}\n.cht [data-color=\"yellow\"] {\n  --tint: var(--cht-yellow);\n}\n.cht [data-color=\"red\"] {\n  --tint: var(--cht-red);\n}\n.cht [data-color=\"teal\"] {\n  --tint: var(--cht-teal);\n}\n.cht [data-color=\"purple\"] {\n  --tint: var(--cht-purple);\n}\n.cht [data-color=\"orange\"] {\n  --tint: var(--cht-orange);\n}\n.cht [data-color=\"pink\"] {\n  --tint: var(--cht-pink);\n}\n.cht [data-color=\"indigo\"] {\n  --tint: var(--cht-indigo);\n}\n.cht [data-color=\"gray\"] {\n  --tint: var(--cht-gray);\n}\n\n/* Our own buttons; the app's have their own look. */\n.cht button[class^=\"cht-\"],\n.cht-item button,\n.cht-layouts button,\n.cht-tabs button,\n.cht-days button,\n.cht-colors button {\n  border: 0;\n  background: none;\n  color: inherit;\n  font: inherit;\n  text-align: left;\n  cursor: pointer;\n}\n.cht :focus-visible {\n  outline: 2px solid var(--cht-accent);\n  outline-offset: 1px;\n}\n.cht .cht-icon {\n  display: block;\n  flex: none;\n}\n.cht-cut {\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.cht-space {\n  flex: 1;\n}\n.cht-hint {\n  margin: 0.5rem 0 0;\n  color: var(--text-metadata);\n  font-size: 0.8125rem;\n  line-height: 1.1875rem;\n}\n.cht-none {\n  color: var(--text-metadata);\n}\n\n/* The tab. */\n.cht-root {\n  display: flex;\n  height: 100%;\n  min-width: 0;\n  min-height: 0;\n}\n.cht-center {\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  gap: 0.75rem;\n  padding: 1.5rem;\n  color: var(--text-metadata);\n  text-align: center;\n}\n.cht-center p {\n  margin: 0;\n}\n.cht-pages {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  min-width: 0;\n  min-height: 0;\n}\n.cht-work {\n  display: flex;\n  flex: 1;\n  min-width: 0;\n  min-height: 0;\n}\n.cht-head,\n.cht-row {\n  display: flex;\n  flex: none;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0.375rem;\n  padding: 0.5rem 0.75rem;\n}\n.cht-head {\n  flex-wrap: nowrap;\n  align-items: start;\n  container: cht-head / inline-size;\n}\n/* The filters, out in a narrow tab, take room from the tools beside them. */\n@container cht-head (max-width: 30rem) {\n  .cht [aria-expanded=\"true\"] ~ .cht-tools {\n    gap: 0.1875rem;\n  }\n  .cht [aria-expanded=\"true\"] ~ .cht-tools button {\n    width: 1.75rem;\n  }\n  .cht [aria-expanded=\"true\"] ~ .cht-tools button.cht-new {\n    justify-content: center;\n    margin-left: 0;\n    padding: 0;\n  }\n  .cht [aria-expanded=\"true\"] ~ .cht-tools .cht-new > span {\n    display: none;\n  }\n}\n/* So they do beside the swimlanes' buttons in a narrow Kanban. */\n@container cht-head (max-width: 43rem) {\n  .cht .cht-layouts + .cht-layouts ~ [aria-expanded=\"true\"] ~ .cht-tools {\n    button.cht-new {\n      justify-content: center;\n      width: 2rem;\n      padding: 0;\n    }\n    .cht-new > span {\n      display: none;\n    }\n  }\n}\n/* More of them than fit beside the tools go to a row of their own. */\n.cht-filters {\n  display: flex;\n  flex: 1;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0.375rem;\n  min-width: 0;\n  margin: 0;\n  /* As tall as the tools with one row of them. */\n  padding: 0.125rem 0;\n  border: 0;\n  container: cht-filters / inline-size;\n}\n.cht-filters[data-closed] {\n  display: none;\n}\n.cht-filters[data-slides] {\n  clip-path: inset(-0.25rem);\n  transition:\n    display 180ms allow-discrete,\n    clip-path 180ms ease-out,\n    opacity 180ms ease-out,\n    translate 180ms ease-out;\n}\n.cht-filters[data-slides][data-closed] {\n  clip-path: inset(-0.25rem 100% -0.25rem 0);\n  opacity: 0;\n  translate: -1rem 0;\n}\n@starting-style {\n  .cht-filters[data-slides]:not([data-closed]) {\n    clip-path: inset(-0.25rem 100% -0.25rem 0);\n    opacity: 0;\n    translate: -1rem 0;\n  }\n}\n@media (prefers-reduced-motion: reduce) {\n  .cht-filters[data-slides] {\n    transition: none;\n  }\n}\n.cht button.cht-filters-button {\n  position: relative;\n}\n.cht-filters-button[data-on]::after {\n  position: absolute;\n  top: 0.25rem;\n  right: 0.25rem;\n  width: 0.4375rem;\n  height: 0.4375rem;\n  border-radius: 50%;\n  background: var(--cht-accent);\n  content: \"\";\n}\n.cht-filter-icon {\n  display: none;\n}\n/* Names where all six fit on the row, else icons (`data-bare`, below). */\n@container cht-filters (max-width: 33rem) {\n  .cht .cht-filter button.cht-pill {\n    padding: 0 0.4375rem;\n  }\n  /* With one chosen, its own button clears all. */\n  .cht-filter .cht-filter-icon ~ .cht-icon,\n  .cht-filters:not(:has([data-on] ~ [data-on])) .cht-clear-all {\n    display: none;\n  }\n}\n.cht-tools {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 0.375rem;\n  margin-left: auto;\n}\n.cht-row {\n  padding-block: 0 0.5rem;\n}\n.cht-banner {\n  flex: none;\n  margin: 0 0.75rem 0.5rem;\n  color: var(--text-metadata);\n  font-size: 0.8125rem;\n}\n.cht button.cht-tool,\n.cht button.cht-small-tool {\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 2rem;\n  height: 2rem;\n  padding: 0;\n  border-radius: 0.5rem;\n}\n.cht button.cht-small-tool {\n  width: 1.5rem;\n  height: 1.5rem;\n  border-radius: 0.375rem;\n  color: var(--text-metadata);\n}\n.cht button.cht-tool:hover,\n.cht button.cht-tool[aria-pressed=\"true\"],\n.cht button.cht-tool[aria-expanded=\"true\"],\n.cht button.cht-small-tool:hover,\n.cht button.cht-small-tool[aria-expanded=\"true\"] {\n  background: var(--cht-hover);\n  color: var(--text-standard);\n}\n.cht button.cht-new {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  gap: 0.25rem;\n  height: 2rem;\n  margin-left: 0.25rem;\n  padding: 0 0.75rem 0 0.625rem;\n  border-radius: 0.625rem;\n  background: var(--cht-accent);\n  color: #fff;\n  font-weight: 500;\n  white-space: nowrap;\n}\n.cht button.cht-new:hover {\n  background: color-mix(in srgb, black 10%, var(--cht-accent));\n}\n.cht-layouts {\n  display: inline-flex;\n  gap: 0.125rem;\n  height: 2rem;\n  margin-right: 0.25rem;\n  padding: 0.125rem;\n  border-radius: 0.5rem;\n  background: var(--surface-inset);\n}\n.cht .cht-layouts button {\n  display: grid;\n  place-items: center;\n  width: 1.75rem;\n  padding: 0;\n  border-radius: 0.375rem;\n  color: var(--text-subtle);\n}\n.cht .cht-layouts button[aria-pressed=\"true\"] {\n  background: color-mix(in srgb, var(--text-standard) 14%, transparent);\n  color: var(--text-standard);\n}\n.cht button.cht-plain {\n  padding: 0.25rem 0.375rem;\n  color: var(--text-metadata);\n  font-size: 0.8125rem;\n}\n.cht button.cht-plain:hover {\n  color: var(--text-standard);\n}\n.cht button.cht-pill,\n.cht-filter[data-on] {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.375rem;\n  min-width: 0;\n  max-width: 100%;\n  height: 1.75rem;\n  padding: 0 0.625rem;\n  border-radius: 0.5rem;\n  background: var(--surface-inset);\n  font-size: 0.8125rem;\n  font-weight: 500;\n  white-space: nowrap;\n}\n.cht button.cht-pill:hover {\n  background: color-mix(in srgb, var(--text-standard) 6%, var(--surface-inset));\n}\n.cht-filter {\n  display: inline-flex;\n  min-width: 0;\n  max-width: 100%;\n}\n.cht-filter[data-on] {\n  gap: 0;\n  padding: 0;\n}\n.cht button.cht-clear {\n  padding: 0 0.5rem 0 0;\n  color: var(--text-metadata);\n}\n\n.cht-input {\n  margin-top: 0.375rem;\n}\n\n/* Marks. */\n.cht-mark {\n  display: inline-flex;\n  flex: none;\n  color: var(--text-subtle);\n}\n.cht-mark[data-lane-type=\"doing\"],\n.cht-mark[data-priority=\"high\"] {\n  color: var(--cht-orange);\n}\n.cht-mark[data-lane-type=\"done\"],\n:is(.cht-mark, .cht-tile)[data-kind=\"improvement\"] {\n  color: var(--cht-green);\n}\n:is(.cht-mark, .cht-tile)[data-kind=\"task\"],\n.cht-mark[data-priority=\"low\"] {\n  color: var(--cht-blue);\n}\n:is(.cht-mark, .cht-tile)[data-kind=\"bug\"],\n.cht-mark[data-priority=\"urgent\"] {\n  color: var(--cht-red);\n}\n:is(.cht-mark, .cht-tile)[data-kind=\"feature\"] {\n  color: var(--cht-indigo);\n}\n.cht-mark[data-priority=\"medium\"] {\n  color: var(--cht-yellow);\n}\n.cht-tile {\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 1.25rem;\n  height: 1.25rem;\n  border-radius: 0.3125rem;\n  background: color-mix(in srgb, currentcolor 16%, transparent);\n}\n.cht-dot {\n  flex: none;\n  width: 0.5rem;\n  height: 0.5rem;\n  border-radius: 50%;\n  background: var(--tint);\n}\n.cht-count {\n  flex: none;\n  padding: 0 0.4375rem;\n  border-radius: 0.625rem;\n  background: var(--cht-line);\n  color: var(--text-subtle);\n  font-size: 0.75rem;\n  font-weight: 500;\n  line-height: 1.25rem;\n}\n.cht-chips {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0.3125rem;\n  min-width: 0;\n}\n.cht-chip {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.3125rem;\n  max-width: 100%;\n  height: 1.375rem;\n  padding: 0 0.4375rem;\n  border: 1px solid var(--cht-line);\n  border-radius: 0.375rem;\n  color: var(--text-subtle);\n  font-size: 0.75rem;\n  font-weight: 500;\n  white-space: nowrap;\n}\n.cht-chip[data-late] {\n  color: var(--cht-red);\n}\n.cht-face {\n  display: inline-grid;\n  flex: none;\n  place-items: center;\n  width: 1.25rem;\n  height: 1.25rem;\n  overflow: hidden;\n  border-radius: 50%;\n  background: var(--tint, var(--cht-gray));\n  color: light-dark(#fff, #1c1e24);\n  font-size: 0.6875rem;\n  font-weight: 600;\n}\n.cht-face[data-agent] {\n  border-radius: 0.375rem;\n}\n.cht-face img {\n  width: 100%;\n  height: 100%;\n  object-fit: cover;\n}\n.cht-faces {\n  display: inline-flex;\n  flex: none;\n}\n.cht-faces > * + * {\n  margin-left: -0.375rem;\n}\n.cht-who {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.375rem;\n  min-width: 0;\n}\n.cht-id {\n  display: flex;\n  align-items: center;\n  gap: 0.4375rem;\n  min-width: 0;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n  font-weight: 500;\n  line-height: 1.25rem;\n}\n.cht-id .cht-id {\n  flex: none;\n}\n/* Digits sit this much above the middle of their line. */\n.cht-id .cht-mark {\n  translate: 0 -0.03em;\n}\n.cht-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.5rem;\n  min-height: 1.25rem;\n}\n.cht-title {\n  font-weight: 500;\n  line-height: 1.25rem;\n  overflow-wrap: anywhere;\n}\n\n.cht-title[data-done] {\n  color: var(--text-metadata);\n}\n.cht-card .cht-title {\n  display: -webkit-box;\n  overflow: hidden;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 3;\n}\n/* What a task waits for: on a card, in a row, over a task's fields. Red only\n * for whom it waits for. */\n.cht-waits {\n  display: flex;\n  flex-direction: column;\n  gap: 0.125rem;\n  color: var(--text-subtle);\n  font-size: 0.8125rem;\n  line-height: 1.125rem;\n}\n.cht-waits strong {\n  font-weight: 500;\n}\n.cht-waits > span {\n  display: -webkit-box;\n  overflow: hidden;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 2;\n  overflow-wrap: anywhere;\n}\n.cht-waits-line {\n  display: flex;\n  flex: 0 1 auto;\n  align-items: center;\n  gap: 0.375rem;\n  min-width: 1rem;\n  max-width: 55%;\n  color: var(--text-subtle);\n  font-size: 0.8125rem;\n}\n.cht [data-waiting] :is(strong, h3, .cht-waits-line) {\n  color: var(--cht-red);\n}\n/* The Overview: cards of numbers, lists and bars. */\n.cht-overview {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  align-items: center;\n  gap: 1rem;\n  min-width: 0;\n  min-height: 0;\n  padding: 0.25rem 0.75rem 1.25rem;\n  overflow-y: auto;\n}\n.cht-overview > * {\n  flex: none;\n  width: 100%;\n  max-width: 68.75rem;\n}\n.cht-group,\n.cht button.cht-number {\n  border-radius: 0.75rem;\n  background: var(--cht-card);\n  box-shadow: 0 1px 2px light-dark(rgb(0 0 0 / 8%), transparent);\n}\n.cht-group {\n  display: flex;\n  flex-direction: column;\n  gap: 0.75rem;\n  min-width: 0;\n  padding: 1rem;\n}\n.cht-group h2 {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  margin: 0;\n  font-size: 0.9375rem;\n  font-weight: 600;\n}\n.cht-group > p {\n  margin: 0;\n}\n.cht-numbers {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(9rem, 1fr));\n  gap: 0.75rem;\n}\n.cht button.cht-number {\n  display: flex;\n  flex-direction: column;\n  gap: 0.375rem;\n  padding: 0.875rem;\n}\n.cht button.cht-number:hover {\n  background: color-mix(in srgb, var(--text-standard) 4%, var(--cht-card));\n}\n.cht-number > span {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  color: var(--text-subtle);\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.cht-number > [data-tone=\"doing\"] {\n  color: var(--cht-orange);\n}\n.cht-number > [data-tone=\"overdue\"] {\n  color: var(--cht-red);\n}\n.cht-number > [data-tone=\"done\"] {\n  color: var(--cht-green);\n}\n.cht-number > strong {\n  font-size: 1.625rem;\n  font-weight: 600;\n  line-height: 2rem;\n}\n.cht-progress {\n  display: flex;\n  gap: 2px;\n  height: 0.625rem;\n  overflow: hidden;\n  border-radius: 0.3125rem;\n  background: var(--cht-line);\n}\n.cht-progress > span,\n.cht-legend > span::before {\n  background: color-mix(in srgb, var(--cht-gray) 50%, transparent);\n}\n.cht-progress > [data-lane-type=\"todo\"],\n.cht-legend > [data-lane-type=\"todo\"]::before {\n  background: var(--cht-gray);\n}\n.cht-progress > [data-lane-type=\"doing\"],\n.cht-legend > [data-lane-type=\"doing\"]::before {\n  background: var(--cht-orange);\n}\n.cht-progress > [data-lane-type=\"done\"],\n.cht-legend > [data-lane-type=\"done\"]::before {\n  background: var(--cht-green);\n}\n.cht-legend {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.25rem 1rem;\n  color: var(--text-subtle);\n  font-size: 0.8125rem;\n}\n.cht-legend > span {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.375rem;\n}\n.cht-legend > span::before {\n  width: 0.5rem;\n  height: 0.5rem;\n  border-radius: 50%;\n  content: \"\";\n}\n.cht-legend > strong {\n  margin-left: auto;\n  color: var(--text-standard);\n  font-weight: 500;\n}\n.cht-pair {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));\n  align-items: start;\n  gap: 1rem;\n}\n/* What is pressed in a card reaches past its text, which stays in line. */\n.cht-rows,\n.cht-loads {\n  margin: 0 -0.375rem;\n}\n.cht-rows {\n  display: flex;\n  flex-direction: column;\n}\n.cht-row-id {\n  flex: none;\n  min-width: 1.75rem;\n  color: var(--text-metadata);\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n.cht button.cht-part,\n.cht button.cht-load {\n  min-width: 0;\n  padding: 0.375rem;\n  border-radius: 0.375rem;\n  font-weight: 500;\n}\n.cht button.cht-part:hover,\n.cht button.cht-load:hover {\n  background: var(--cht-hover);\n}\n.cht button.cht-part {\n  display: flex;\n  flex-direction: column;\n  gap: 0.25rem;\n}\n.cht-part > span {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n}\n.cht-overview small {\n  margin-left: auto;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n  font-weight: 400;\n  white-space: nowrap;\n}\n.cht-part > i {\n  height: 0.375rem;\n  overflow: hidden;\n  border-radius: 0.1875rem;\n  background: color-mix(in srgb, var(--text-metadata) 22%, transparent);\n}\n.cht-part b {\n  display: block;\n  height: 100%;\n  border-radius: inherit;\n  background: var(--cht-accent);\n}\n/* Two columns at most, in line with the pairs of cards. */\n.cht-loads {\n  display: grid;\n  grid-template-columns: repeat(\n      auto-fit,\n      minmax(min(100%, max(21rem, 40%)), 1fr)\n    );\n  gap: 0 2.25rem;\n}\n.cht button.cht-load {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  min-height: 2.25rem;\n}\n.cht-load small {\n  display: inline-flex;\n  gap: 0.625rem;\n}\n.cht-load em {\n  color: var(--cht-red);\n  font-style: normal;\n}\n.cht-load strong {\n  flex: none;\n  min-width: 3.25rem;\n  font-size: 0.8125rem;\n  font-weight: 500;\n  text-align: right;\n}\n.cht-nobody {\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 1.25rem;\n  height: 1.25rem;\n  border: 1px dashed var(--cht-line);\n  border-radius: 50%;\n  color: var(--text-metadata);\n}\n\n/* Lanes and cards. */\n.cht-board {\n  display: flex;\n  flex: 1;\n  gap: 0.75rem;\n  min-height: 0;\n  padding: 0.25rem 0.75rem 0.75rem;\n  overflow: auto hidden;\n}\n.cht-board[data-density=\"compact\"],\n.cht-lifted[data-density=\"compact\"] {\n  --card-gap: 0.25rem;\n  --card-padding: 0.4375rem 0.625rem;\n}\n.cht-lane {\n  display: flex;\n  flex: 1 0 15rem;\n  flex-direction: column;\n  max-width: 18.75rem;\n  border-radius: 0.75rem;\n  background: var(--cht-lane);\n}\n.cht-lane-head {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 0.5rem;\n  min-height: 2.5rem;\n}\n.cht-lane .cht-lane-head {\n  min-height: 2.75rem;\n  padding: 0.25rem 0.5rem 0 0.875rem;\n}\n.cht-lane-head h3 {\n  margin: 0;\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n.cht-lane-head .cht-small-tool + span {\n  margin-left: -0.375rem;\n}\n.cht-cards {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: var(--card-gap, 0.5rem);\n  min-height: 0;\n  padding: 0.25rem 0.5rem 0.5rem;\n  overflow-y: auto;\n  scrollbar-width: thin;\n}\n.cht-card {\n  display: flex;\n  flex: none;\n  flex-direction: column;\n  gap: 0.375rem;\n  padding: var(--card-padding, 0.6875rem 0.75rem);\n  border-radius: 0.625rem;\n  background: var(--cht-card);\n  box-shadow: 0 1px 2px light-dark(rgb(0 0 0 / 8%), transparent);\n  cursor: pointer;\n  user-select: none;\n}\n.cht-card:hover {\n  background: color-mix(in srgb, var(--text-standard) 4%, var(--cht-card));\n}\n.cht-card[data-waiting],\n.cht-waiting-note[data-waiting] {\n  outline: 1px solid color-mix(in srgb, var(--cht-red) 55%, transparent);\n  outline-offset: -1px;\n  background: color-mix(in srgb, var(--cht-red) 12%, var(--cht-card));\n}\n.cht-card[data-waiting]:hover {\n  background: color-mix(in srgb, var(--cht-red) 18%, var(--cht-card));\n}\n.cht-card[data-selected] {\n  box-shadow: 0 0 0 2px var(--cht-accent);\n}\n.cht-card[data-dragged] {\n  opacity: 0.4;\n}\n.cht-card[data-hidden] {\n  display: none;\n}\n.cht-lifted {\n  box-shadow: 0 0.5rem 1.5rem rgb(0 0 0 / 30%);\n  cursor: grabbing;\n  rotate: 1.5deg;\n}\n.cht-gap {\n  flex: none;\n  border: 1.5px dashed color-mix(in srgb, var(--cht-accent) 70%, transparent);\n  border-radius: 0.625rem;\n  background: color-mix(in srgb, var(--cht-accent) 8%, transparent);\n}\n.cht-older {\n  margin: 0;\n  padding: 0.25rem 0.375rem;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n\n/* Swimlanes: the lanes' heads stay above, the rows scroll as one. */\n.cht-board[data-swimlanes] {\n  padding-top: 0;\n  overflow: auto;\n}\n.cht-swimlanes {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  gap: 0.75rem;\n  width: max-content;\n  height: max-content;\n  padding-bottom: 0.75rem;\n}\n.cht-swimlane-heads {\n  position: sticky;\n  z-index: 1;\n  top: 0;\n  display: flex;\n  flex-direction: column;\n  gap: 0.5rem;\n  padding-block: 0.25rem;\n  background: var(--cht-panel);\n}\n.cht-cells {\n  display: flex;\n  gap: 0.75rem;\n  padding-inline: 0.625rem;\n}\n.cht-cells > .cht-lane,\n.cht-cell {\n  flex: 0 0 16.25rem;\n  min-width: 0;\n}\n.cht-cell {\n  display: flex;\n  flex-direction: column;\n  gap: var(--card-gap, 0.5rem);\n}\n.cht-swimlane {\n  padding-bottom: 0.625rem;\n  border-radius: 0.75rem;\n  background: var(--cht-lane);\n}\n.cht-swimlane:has(> [aria-expanded=\"false\"]) {\n  padding-bottom: 0;\n}\n.cht button.cht-swimlane-name {\n  position: sticky;\n  left: 0;\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  max-width: 100%;\n  padding: 0.5625rem 0.75rem;\n  font-weight: 600;\n}\n.cht button.cht-add {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 0.5rem;\n  padding: 0.3125rem 0.375rem;\n  border-radius: 0.5rem;\n  color: var(--text-metadata);\n  font-weight: 500;\n  white-space: nowrap;\n}\n.cht button.cht-add:hover {\n  color: var(--text-standard);\n}\n.cht button.cht-add-lane {\n  margin-top: 0.375rem;\n  background: var(--surface-inset);\n}\n.cht-empty {\n  display: grid;\n  flex: none;\n  place-items: center;\n  min-height: 4rem;\n  margin: 0;\n  border: 1px dashed var(--cht-line);\n  border-radius: 0.625rem;\n  color: var(--text-metadata);\n}\n.cht-list {\n  flex: 1;\n  min-height: 0;\n  padding: 0 0.75rem 1rem;\n  overflow-y: auto;\n}\n.cht-list section {\n  margin-bottom: 0.75rem;\n}\n.cht-list .cht-lane-head {\n  border-bottom: 1px solid var(--cht-line);\n}\n:is(.cht-list, .cht-overview) .cht-task-row {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  min-height: 2.4375rem;\n  padding: 0 0.375rem;\n  border-bottom: 1px solid color-mix(in srgb, var(--cht-line) 55%, transparent);\n  cursor: pointer;\n}\n.cht-overview .cht-task-row {\n  min-height: 2.25rem;\n  border: 0;\n  border-radius: 0.375rem;\n}\n.cht-list[data-density=\"compact\"] .cht-task-row {\n  min-height: 1.9375rem;\n}\n.cht-task-row:hover,\n.cht-task-row[data-selected] {\n  background: var(--cht-hover);\n}\n.cht-task-row[data-waiting] {\n  /* Square, so the bar is straight. */\n  border-radius: 0;\n  background: color-mix(in srgb, var(--cht-red) 12%, transparent);\n  box-shadow: inset 3px 0 0 var(--cht-red);\n}\n.cht-task-row[data-waiting]:hover,\n.cht-task-row[data-waiting][data-selected] {\n  background: color-mix(in srgb, var(--cht-red) 20%, transparent);\n}\n.cht-task-row .cht-title {\n  flex: 1;\n  min-width: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.cht-task-row .cht-chips {\n  flex-wrap: nowrap;\n}\n.cht-list {\n  container: cht-list / inline-size;\n}\n.cht-all-waiting {\n  container: cht-waiting / inline-size;\n}\n/* Below the title where there is no room beside it. */\n@container cht-waiting (max-width: 34rem) {\n  .cht-task-row {\n    flex-wrap: wrap;\n    row-gap: 0;\n    padding-block: 0.375rem;\n  }\n  .cht-waits-line {\n    order: 1;\n    flex-basis: 100%;\n    max-width: none;\n  }\n}\n/* With little room, only what needs someone. */\n@container cht-list (max-width: 34rem) {\n  .cht-list .cht-waits-line > .cht-cut {\n    position: absolute;\n    width: 1px;\n    clip-path: inset(50%);\n  }\n  .cht-list .cht-waits-line {\n    position: relative;\n  }\n  .cht-task-row\n    :is(\n      .cht-chip:not([data-blocked], [data-late]),\n      .cht-chips:not(:has([data-blocked], [data-late]))\n    ) {\n    display: none;\n  }\n  .cht-task-row .cht-chip[data-blocked] {\n    position: relative;\n    padding: 0;\n    border: 0;\n  }\n  .cht-task-row .cht-chip[data-blocked] > span {\n    position: absolute;\n    width: 1px;\n    overflow: hidden;\n    clip-path: inset(50%);\n  }\n}\n\n/* A task. */\n.cht .cht-panel:focus-visible {\n  outline: none;\n}\n/* A card as tall as the lanes. */\n.cht-panel {\n  display: flex;\n  position: relative;\n  flex: 1;\n  flex-direction: column;\n  min-width: 0;\n  margin: 0.25rem 0.75rem calc(0.75rem + var(--cht-scrollbar, 0px));\n  border: 1px solid var(--cht-line);\n  border-radius: 0.75rem;\n}\n.cht-panel[data-beside] {\n  /* Set by the app as its edge is dragged. */\n  flex: 0 0 var(--secondary-panel-width, 22.5rem);\n}\n/* Lanes scroll away before the task's edge, not under it. */\n.cht-work[data-beside] > :is(.cht-board, .cht-list, .cht-overview) {\n  padding-right: 0;\n}\n.cht-panel-head {\n  display: flex;\n  flex: none;\n  align-items: center;\n  gap: 0.25rem;\n  min-height: 3rem;\n  padding: 0 0.75rem 0 1.125rem;\n  container: cht-panel-head / inline-size;\n}\n/* Names say more than icons where both don't fit. */\n@container cht-panel-head (max-width: 20.25rem) {\n  .cht-tabs .cht-icon {\n    display: none;\n  }\n}\n.cht-tabs {\n  display: inline-flex;\n  gap: 0.25rem;\n}\n.cht .cht-tabs button {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.375rem;\n  padding: 0.3125rem 0.625rem;\n  border-radius: 0.5rem;\n  color: var(--text-metadata);\n  font-size: 0.8125rem;\n  font-weight: 500;\n}\n/* Its icon, without a fill around it, in line with the task below. */\n.cht .cht-tabs button.cht-back {\n  margin-left: -0.625rem;\n}\n.cht .cht-tabs button:hover {\n  color: var(--text-standard);\n}\n.cht .cht-tabs button[aria-pressed=\"true\"] {\n  background: var(--cht-fill);\n  color: var(--text-standard);\n}\n.cht-panel-body {\n  flex: 1;\n  min-height: 0;\n  overflow-y: auto;\n  border-radius: 0 0 0.6875rem 0.6875rem;\n}\n/* The chat scrolls itself, above its reply box. */\n.cht-panel-body:has(> :is(.cht-chat, .cht-no-chat)) {\n  display: flex;\n  overflow: hidden;\n}\n.cht-chat {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  min-width: 0;\n  min-height: 0;\n}\n.cht-no-chat {\n  display: flex;\n  flex: 1;\n  flex-direction: column;\n  justify-content: center;\n  min-width: 0;\n  padding: 1.125rem;\n}\n.cht-details {\n  display: flex;\n  flex-direction: column;\n  padding: 0.25rem 1.125rem 1.125rem;\n}\n.cht-field {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 0.5rem;\n  min-height: 2.625rem;\n  padding: 0.25rem 0;\n  border-bottom: 1px solid var(--cht-line);\n}\n.cht-field-name {\n  display: inline-flex;\n  flex: none;\n  align-items: center;\n  gap: 0.625rem;\n  color: var(--text-subtle);\n}\n.cht-value {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  justify-content: flex-end;\n  gap: 0.25rem;\n  min-width: 0;\n}\n.cht-value.cht-one-line {\n  flex-wrap: nowrap;\n}\n.cht button.cht-control {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.375rem;\n  min-width: 0;\n  max-width: 100%;\n  min-height: 2rem;\n  padding: 0.25rem 1rem;\n  border-radius: var(--cht-radius);\n  background: var(--cht-fill);\n  font-weight: 500;\n  white-space: nowrap;\n}\n.cht button.cht-control:hover,\n.cht button.cht-control[aria-expanded=\"true\"] {\n  background: var(--cht-fill-hover);\n}\n.cht button.cht-plus {\n  display: grid;\n  flex: none;\n  place-items: center;\n  width: 1.25rem;\n  height: 1.25rem;\n  padding: 0;\n  border-radius: 0.375rem;\n  background: var(--surface-inset);\n}\n.cht button.cht-plus:hover,\n.cht button.cht-plus[aria-expanded=\"true\"] {\n  background: var(--cht-fill);\n}\n.cht-field .cht-face {\n  width: 1rem;\n  height: 1rem;\n  font-size: 0.5625rem;\n}\n.cht-section {\n  padding-top: 0.875rem;\n}\n.cht-section > header {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  min-height: 1.75rem;\n}\n.cht-section h3 {\n  margin: 0;\n  font-size: 0.875rem;\n  font-weight: 600;\n}\n.cht-waiting-note {\n  margin-bottom: 0.5rem;\n  padding: 0.625rem 0.75rem 0.75rem;\n  border-radius: 0.625rem;\n  background: var(--surface-inset);\n  line-height: 1.25rem;\n}\n.cht-waiting-note h3 {\n  margin: 0;\n  font-size: 0.875rem;\n  font-weight: 500;\n}\n.cht-waiting-note[data-waiting] h3 {\n  color: var(--cht-red);\n}\n.cht-waiting-note p {\n  margin: 0.125rem 0 0;\n  overflow-wrap: anywhere;\n}\n.cht-waiting-note form {\n  margin-top: 0.625rem;\n}\n.cht-text,\n.cht-notes {\n  display: block;\n  width: calc(100% + 0.75rem);\n  min-width: 0;\n  margin: 0 -0.375rem;\n  padding: 0.25rem 0.375rem;\n  overflow: hidden;\n  border: 0;\n  border-radius: 0.375rem;\n  background: none;\n  color: inherit;\n  font: inherit;\n  line-height: 1.375rem;\n  overflow-wrap: anywhere;\n  resize: none;\n}\n.cht-text:is(textarea):hover,\n.cht-text:is(textarea):focus,\n.cht-notes[role=\"button\"]:hover {\n  background: var(--cht-hover);\n}\n.cht-notes[role=\"button\"] {\n  cursor: text;\n}\n.cht-text::placeholder {\n  color: var(--text-metadata);\n}\n.cht-text-title {\n  margin-block: 0.25rem 0.5rem;\n  font-size: 1.125rem;\n  font-weight: 600;\n  line-height: 1.5rem;\n}\n.cht-text-notes,\n.cht-notes {\n  min-height: 4rem;\n}\n.cht-link-row {\n  display: flex;\n  align-items: center;\n  gap: 0.25rem;\n  padding: 0.25rem 0;\n}\n.cht-link-row > div {\n  flex: 1;\n  min-width: 0;\n  overflow-wrap: anywhere;\n}\n.cht-link-kind {\n  display: block;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht button.cht-link-task {\n  max-width: 100%;\n  padding: 0;\n  overflow: hidden;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n.cht button.cht-link-task:hover {\n  text-decoration: underline;\n}\n.cht-created {\n  margin: 0.75rem 0 0;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht-history {\n  display: flex;\n  flex-direction: column;\n  gap: 0.875rem;\n  margin: 0;\n  padding: 0.5rem 1.125rem 1.125rem;\n  list-style: none;\n}\n.cht-history li {\n  display: flex;\n  gap: 0.625rem;\n}\n.cht-history li > div {\n  min-width: 0;\n}\n.cht-history b {\n  font-weight: 600;\n}\n.cht-history time {\n  margin-left: 0.25rem;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht-change {\n  display: flex;\n  flex-wrap: wrap;\n  align-items: center;\n  gap: 0 0.25rem;\n  min-height: 1.5rem;\n  color: var(--text-subtle);\n  overflow-wrap: anywhere;\n}\n.cht-change p {\n  flex: 1;\n  margin: 0;\n}\n.cht-change del,\n.cht-change ins {\n  display: -webkit-box;\n  width: 100%;\n  overflow: hidden;\n  -webkit-box-orient: vertical;\n  -webkit-line-clamp: 4;\n  color: var(--text-metadata);\n  white-space: pre-line;\n}\n.cht-change ins {\n  color: inherit;\n  text-decoration: none;\n}\n@media (hover: hover) {\n  .cht-change button {\n    opacity: 0;\n  }\n  .cht-change:hover button,\n  .cht-change button:focus-visible {\n    opacity: 1;\n  }\n}\n\n/* Menus, in the browser's top layer. */\n.cht-menu {\n  --cht-fill: var(--affordance-floating-control, var(--cht-line));\n  --cht-fill-hover: var(--affordance-floating-control-hover, var(--cht-hover));\n  position: fixed;\n  inset: auto;\n  width: max-content;\n  min-width: 11.5rem;\n  max-width: min(20rem, calc(100vw - 1rem));\n  max-height: min(28rem, calc(100vh - 1rem));\n  margin: 0;\n  padding: 0.25rem;\n  overflow-y: auto;\n  border: 1px solid transparent;\n  border-radius: var(--radius-container, 0.75rem);\n  outline: none;\n  background: var(--surface-elevated-glass, var(--cht-menu));\n  backdrop-filter: blur(8px);\n  box-shadow: var(--shadow-popover, 0 0.75rem 2rem rgb(0 0 0 / 25%));\n  color: var(--text-standard);\n  font-size: 0.875rem;\n  font-weight: 400;\n  scrollbar-width: thin;\n}\n.cht-item {\n  display: flex;\n  align-items: center;\n  border-radius: calc(var(--radius-container, 0.75rem) - 0.3125rem);\n}\n.cht-item:hover,\n.cht-item:focus-within {\n  background: var(--cht-hover);\n}\n.cht-item > button[role] {\n  display: flex;\n  flex: 1;\n  align-items: center;\n  gap: 0.5rem;\n  min-width: 0;\n  min-height: 2rem;\n  padding: 0 0.75rem;\n  outline: none;\n  white-space: nowrap;\n}\n.cht-item[data-tone=\"danger\"] {\n  color: var(--cht-red);\n}\n.cht-more {\n  margin-left: auto;\n  padding-left: 0.75rem;\n  color: var(--text-metadata);\n}\n.cht button.cht-edit {\n  flex: none;\n  padding: 0.375rem 0.5rem;\n  color: var(--text-metadata);\n}\n.cht button.cht-edit:hover {\n  color: var(--text-standard);\n}\n.cht-rule {\n  height: 1px;\n  margin: 0.25rem -0.25rem;\n  border: 0;\n  background: var(--cht-line);\n}\n.cht-caption {\n  padding: 0.375rem 0.75rem 0.125rem;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht-box {\n  padding: 0.375rem 0.75rem;\n}\n.cht-input {\n  display: block;\n  width: 100%;\n  height: 2rem;\n  padding: 0 0.625rem;\n  border: 1px solid var(--cht-line);\n  border-radius: 0.5rem;\n  background: var(--cht-panel);\n  color: inherit;\n  font: inherit;\n}\n.cht .cht-search:focus-visible {\n  outline: none;\n}\n.cht-input::placeholder,\n.cht-new-title::placeholder,\n.cht-new-notes::placeholder {\n  color: var(--text-metadata);\n}\n.cht-input.cht-description,\n.cht-input.cht-rename {\n  height: auto;\n  padding: 0.375rem 0.625rem;\n  line-height: 1.25rem;\n  resize: none;\n}\n.cht-input.cht-rename {\n  margin: 0;\n  border-color: var(--cht-accent);\n  font-weight: 500;\n}\n.cht-task-row .cht-rename {\n  flex: 1;\n  height: 2rem;\n  padding-block: 0.3125rem;\n}\n.cht-named-text {\n  display: flex;\n  flex-direction: column;\n  min-width: 0;\n  padding-block: 0.25rem;\n}\n.cht-named-text small {\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht-menu > .cht-input {\n  margin-bottom: 0.25rem;\n}\n.cht-colors {\n  display: flex;\n  gap: 0.375rem;\n  padding: 0.25rem 0.375rem 0.375rem;\n}\n.cht .cht-colors button {\n  width: 1rem;\n  height: 1rem;\n  padding: 0;\n  border-radius: 50%;\n  background: var(--tint);\n}\n.cht .cht-colors button[aria-pressed=\"true\"] {\n  box-shadow:\n    0 0 0 2px var(--cht-menu),\n    0 0 0 4px var(--tint);\n}\n.cht-ask {\n  display: flex;\n  flex-wrap: wrap;\n  justify-content: flex-end;\n  gap: 0.375rem;\n  width: 15rem;\n  padding: 0.375rem;\n}\n.cht-ask p {\n  width: 100%;\n  margin: 0 0 0.25rem;\n  line-height: 1.25rem;\n  overflow-wrap: anywhere;\n}\n\n.cht-due {\n  width: 17.5rem;\n  padding: 0.5rem;\n}\n.cht-soon {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.25rem;\n  margin-bottom: 0.5rem;\n}\n.cht-soon button.cht-control {\n  min-height: 1.5rem;\n  padding: 0 0.625rem;\n  font-size: 0.75rem;\n}\n.cht-calendar header {\n  display: flex;\n  align-items: center;\n  gap: 0.25rem;\n  padding-left: 0.5rem;\n}\n.cht-calendar b {\n  flex: 1;\n  font-weight: 600;\n}\n.cht-days {\n  display: grid;\n  grid-template-columns: repeat(7, 1fr);\n  margin-top: 0.25rem;\n  text-align: center;\n}\n.cht-weekday {\n  padding: 0.25rem 0;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht .cht-days button {\n  height: 2rem;\n  padding: 0;\n  border-radius: 0.5rem;\n  text-align: center;\n}\n.cht .cht-days button[data-outside] {\n  color: var(--text-metadata);\n}\n.cht .cht-days button:hover {\n  background: var(--cht-hover);\n}\n.cht .cht-days button[aria-current] {\n  color: var(--cht-accent);\n  font-weight: 600;\n}\n.cht .cht-days button[aria-pressed=\"true\"] {\n  background: var(--cht-accent);\n  color: #fff;\n}\n\n/* Dialogs. */\n.cht-dialog-title {\n  display: inline-flex;\n  align-items: center;\n  gap: 0.5rem;\n  font-size: inherit;\n}\n.cht-form {\n  display: flex;\n  flex-direction: column;\n  gap: 0.75rem;\n}\n.cht-create-more {\n  display: inline-flex;\n  align-items: center;\n  margin-right: auto;\n}\n.cht-new-title {\n  width: 100%;\n  padding: 0.25rem 0;\n  border: 0;\n  outline: none;\n  background: none;\n  color: inherit;\n  font: inherit;\n  font-size: 1.0625rem;\n  font-weight: 600;\n}\n.cht .cht-new-title:focus-visible {\n  outline: none;\n}\n.cht-new-notes {\n  width: 100%;\n  min-height: 5rem;\n  padding: 0.625rem 0.75rem;\n  border: 1px solid var(--cht-line);\n  border-radius: 0.625rem;\n  background: var(--surface-inset);\n  color: inherit;\n  font: inherit;\n  line-height: 1.25rem;\n  resize: vertical;\n}\n.cht-panel-form {\n  display: flex;\n  flex-direction: column;\n  gap: 0.5rem;\n  padding: 0.25rem 0 0.5rem;\n}\n.cht-panel-form .cht-hint {\n  margin: 0;\n}\n.cht-link-field {\n  display: flex;\n  align-items: center;\n  gap: 0.375rem;\n}\n.cht-link-field > :first-child {\n  flex: 1;\n  min-width: 0;\n}\n/* As high as the button beside it. */\n.cht-link-field input {\n  height: 2rem;\n  min-height: 0;\n  padding: 0 0.75rem;\n}\n/* On the red, a field without a ground of its own hardly shows. */\n.cht-waiting-note input {\n  border-color: color-mix(in srgb, var(--text-standard) 22%, transparent);\n  background: var(--cht-panel);\n}\n.cht button.cht-found-task {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  width: 100%;\n  min-height: 2rem;\n  padding: 0 0.5rem;\n  border-radius: 0.5rem;\n}\n.cht button.cht-found-task:hover {\n  background: var(--cht-hover);\n}\n.cht button.cht-found-task[aria-pressed=\"true\"] {\n  background: color-mix(in srgb, var(--cht-accent) 22%, transparent);\n}\n.cht-away {\n  display: flex;\n  flex-direction: column;\n  gap: 0.5rem;\n  /* Room for the tabs' focus ring. */\n  padding-top: 0.25rem;\n}\n.cht-archived {\n  max-height: 21rem;\n  overflow-y: auto;\n}\n.cht-archived-task {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  min-height: 2.75rem;\n}\n.cht-deleted-task {\n  display: flex;\n  flex: 1;\n  align-items: center;\n  gap: 0.5rem;\n  min-width: 0;\n  padding-left: 0.5rem;\n}\n.cht-deleted-task small {\n  flex: none;\n  margin-left: auto;\n  color: var(--text-metadata);\n  font-size: 0.75rem;\n}\n.cht-archived-note {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  min-height: 2.5rem;\n  margin: 0 0 0.25rem;\n  padding: 0.25rem 0.25rem 0.25rem 0.75rem;\n  border-radius: 0.625rem;\n  background: var(--surface-inset);\n  color: var(--text-subtle);\n}\n.cht-pills {\n  display: flex;\n  gap: 0.25rem;\n}\n.cht-pills button.cht-pill {\n  flex: 0 1 auto;\n  gap: 0.3125rem;\n  padding: 0 0.5rem;\n}\n.cht-pills button.cht-named {\n  flex-shrink: 1000;\n  min-width: 5.5rem;\n}\n.cht-pills button.cht-unset {\n  flex: none;\n}\n.cht-link-types {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 0.25rem;\n}\n.cht .cht-link-types button.cht-pill {\n  padding: 0 0.5rem;\n  color: var(--text-subtle);\n}\n.cht .cht-link-types button.cht-pill[aria-pressed=\"true\"] {\n  background: color-mix(in srgb, var(--text-standard) 14%, transparent);\n  color: var(--text-standard);\n}\n.cht-types {\n  display: flex;\n  flex-direction: column;\n  gap: 0.375rem;\n}\n.cht-types label {\n  display: flex;\n  align-items: center;\n  gap: 0.5rem;\n  cursor: pointer;\n}\n.cht-types input {\n  margin: 0;\n  accent-color: var(--cht-accent);\n}\n.cht-permission {\n  display: flex;\n  align-items: center;\n  gap: 1rem;\n  min-height: 2.75rem;\n  border-bottom: 1px solid var(--cht-line);\n}\n.cht-permission:nth-last-of-type(1) {\n  border: 0;\n}\n.cht-permission > span:first-child {\n  flex: 1;\n}\n\n/* In a chat. */\n.cht button.cht-chat-card {\n  display: flex;\n  flex-direction: column;\n  gap: 0.375rem;\n  width: 22rem;\n  max-width: 100%;\n  padding: 0.6875rem 0.75rem;\n  border: 1px solid var(--cht-line);\n  border-radius: 0.75rem;\n  background: var(--cht-card);\n}\n.cht button.cht-chat-card:hover {\n  background: color-mix(in srgb, var(--text-standard) 4%, var(--cht-card));\n}\n.cht-mention {\n  padding: 0 0.3125rem;\n  border-radius: 0.3125rem;\n  background: color-mix(in srgb, var(--cht-accent) 20%, transparent);\n  color: var(--text-mention, var(--cht-accent));\n  font-weight: 500;\n}\n.cht.cht-link {\n  display: inline;\n  font: inherit;\n  font-weight: 500;\n}\n.cht-link .cht-mark {\n  vertical-align: -0.125rem;\n}\n.cht-slot {\n  width: 100%;\n  height: 100%;\n}\n.cht-slot button.cht-chat-card {\n  justify-content: center;\n  gap: 0.125rem;\n  width: 100%;\n  height: 100%;\n  padding-block: 0;\n}\n.cht-slot .cht-title {\n  overflow: hidden;\n  font-size: 0.8125rem;\n  line-height: 1.125rem;\n  text-overflow: ellipsis;\n  white-space: nowrap;\n}\n\n/* The filters where their names don't fit. */\n.cht-filters[data-bare] > * {\n  margin-right: -0.1875rem;\n}\n.cht .cht-filters[data-bare] button.cht-pill {\n  gap: 0.25rem;\n  padding: 0 0.25rem;\n}\n.cht .cht-filters[data-bare] button.cht-clear {\n  padding-right: 0.25rem;\n}\n.cht-filters[data-bare] .cht-filter-icon {\n  display: block;\n}\n.cht .cht-filters[data-bare] :is(.cht-pill .cht-cut, .cht-clear-all) {\n  display: none;\n}\n";

// src/ui/page.tsx
/** What every part of the pages reaches for: the board, the people, and one
	* way to run a change and tell when it fails. */
	const PageContext = react$1.createContext(void 0);
	const PageProvider = PageContext.Provider;
	function usePage() {
		const page = react$1.useContext(PageContext);
		if (!page) throw new Error("Not inside a task page");
		return page;
	}
	/** The app's controls, for what shows both here and in a chat. */
	const UiContext = react$1.createContext(void 0);
	/** The app's own tooltip on `children`, one element of ours; none without
	* `text`. Only for what isn't said in it or beside it. */
	function Hint({ below = false, children, text }) {
		const ui = react$1.useContext(UiContext);
		return ui && text ? /* @__PURE__ */ react$1.createElement(ui.Tooltip, {
			content: text,
			side: below ? "bottom" : "top"
		}, children) : children;
	}
	/** How wide the element is, kept current; 0 until it shows. */
	function useWidth(element) {
		const [width, setWidth] = react$1.useState(0);
		react$1.useLayoutEffect(() => {
			const shown = element.current;
			if (!shown) return;
			const measure = () => setWidth(shown.clientWidth);
			measure();
			const resized = new ResizeObserver(measure);
			resized.observe(shown);
			return () => resized.disconnect();
		}, [element]);
		return width;
	}
	/** Changes with the styles, so an updated plugin brings its own. */
	const STYLE = `${PLUGIN_ID}-${styles_default.length}`;
	/** Our styles and colours, for each separate piece the app places. */
	function Styled({ as: Element = "div", className = "", ...props }) {
		return /* @__PURE__ */ react$1.createElement(Element, {
			...props,
			className: `cht ${className}`
		}, /* @__PURE__ */ react$1.createElement("style", {
			href: STYLE,
			precedence: "medium"
		}, styles_default), props.children);
	}
	/** Escape leaves the field it is pressed in, not the app's tab around it. */
	const onEscape = (leave) => (event) => {
		if (event.key !== "Escape") return;
		event.stopPropagation();
		leave();
	};
	/** Names and pictures of `pubkeys`, kept current. */
	function usePeople(session, pubkeys) {
		const { media, names, profiles } = session;
		const key = pubkeys.join();
		const [, redraw] = react$1.useReducer((count) => count + 1, 0);
		react$1.useEffect(() => {
			const ids = key ? key.split(",") : [];
			const stop = [profiles.subscribe(redraw, ids), names?.subscribe(redraw)];
			profiles.ensure(ids).catch(() => {});
			return () => {
				for (const end of stop) end?.();
			};
		}, [
			key,
			names,
			profiles
		]);
		return (pubkey) => {
			const profile = profiles.snapshot().get(pubkey);
			const fallback = profile?.name ?? pubkey.slice(0, 8);
			return {
				pubkey,
				handle: fallback,
				name: names?.resolve(pubkey, fallback) ?? fallback,
				picture: profile?.picture && media(profile.picture, "avatar"),
				agent: !!profile?.isAgent
			};
		};
	}
	/** Everyone in the channel, by name, the viewer first. */
	function useMembers() {
		const { session, state, viewer } = usePage();
		const known = usePeople(session, [.../* @__PURE__ */ new Set([...state.roster.keys(), ...state.tasks.flatMap((task) => task.assignees)])].sort());
		const person = (pubkey) => {
			const found = known(pubkey);
			return state.roster.get(pubkey) === "bot" ? {
				...found,
				agent: true
			} : found;
		};
		return {
			members: [...state.roster].filter(([, role]) => role !== "writer").map(([pubkey]) => person(pubkey)).sort((a, b) => Number(b.pubkey === viewer) - Number(a.pubkey === viewer) || a.name.localeCompare(b.name)),
			person
		};
	}
	/** How long a notice offers to undo something. */
	const UNDO_MS = 5e3;
	const messageOf = (reason) => reason instanceof Error ? reason.message : "Something went wrong.";
	const FIELD_NAME$1 = {
		kind: "type",
		due: "due date",
		doneWhen: "“done when”",
		refs: "links",
		waiting: "“waiting for”"
	};
	/** Runs changes, with a notice for what went wrong. */
	function useChanges() {
		const { board, channel, closeTask, session, state, ui, viewer } = usePage();
		const { person } = useMembers();
		const failed = (reason) => {
			ui.toast({
				message: messageOf(reason),
				tone: "error"
			});
		};
		/** False when it failed; the person has been told. */
		const attempt = async (work) => {
			try {
				await work();
				return true;
			} catch (reason) {
				failed(reason);
				return false;
			}
		};
		const settle = (result, changes) => {
			if (result.status === "saved") return;
			const { fields, task } = result;
			const what = fields.map((field) => FIELD_NAME$1[field] ?? field).join(", ");
			ui.toast({
				message: `Someone else changed the ${what} of #${task.number} meanwhile.`,
				action: {
					label: "Use mine",
					onClick: () => void edit(task, changes)
				}
			});
		};
		const edit = (task, changes) => attempt(async () => settle(await board.editTask(task, changes), changes));
		const post = async (content, to) => {
			const id = to ? session.messages?.reply(channel, to.root, content, to.mentions) : session.messages?.send(channel, content);
			if (!id) throw new Error("The message couldn't be sent.");
			return id;
		};
		const startChat = (task) => attempt(() => newChat(board, channel, task, post));
		/** Tells people other than the viewer that the task is theirs. */
		const tell = async (task, pubkeys) => {
			const others = pubkeys.filter((pubkey) => pubkey !== viewer).map(person);
			if (!others.length) return;
			try {
				await tellAssigned(board, channel, task, others, post);
			} catch {
				failed(/* @__PURE__ */ new Error("Assigned, but the message couldn't be sent."));
			}
		};
		/** Sets what the task waits for, or ends it, and tells whom that concerns.
		* False when it wasn't saved. */
		const wait = async (task, waiting) => {
			let saved;
			await attempt(async () => {
				const result = await board.editTask(task, { waiting });
				settle(result, { waiting });
				if (result.status === "saved") saved = result.task;
			});
			if (!saved) return false;
			const who = concerned(task.waiting, waiting, viewer);
			if (who && state.roster.has(who)) tellWaiting(board, channel, saved, task.waiting, person(who), post).catch(() => failed(/* @__PURE__ */ new Error("Saved, but the message couldn't be sent.")));
			return true;
		};
		/** Answers whoever asked what `task` waits for, which ends the wait. False
		* when it wasn't sent. */
		const reply = (task, text) => attempt(async () => {
			const { waiting } = task;
			if (!waiting) return;
			const asker = person(waiting.by);
			const sent = await tell$1(board, channel, task, [asker], `@${asker.handle} ${text}`, post);
			if (!await board.messageArrives(sent)) throw new Error("The message couldn't be sent.");
			const over = { waiting: void 0 };
			if (board.can("editTasks")) settle(await board.editTask(task, over), over);
			ui.toast({ message: "Replied in the task's chat." });
		});
		/** Off the board and out of its panel, or back in its lane. */
		const archive = async (task, archived) => {
			if (archived) closeTask(task.id);
			if (!await edit(task, { archived })) return;
			ui.toast({
				message: `#${task.number} ${archived ? "archived" : "restored"}.`,
				...archived ? {
					duration: UNDO_MS,
					action: {
						label: "Undo",
						onClick: () => void edit({
							...task,
							archived
						}, { archived: false })
					}
				} : {}
			});
		};
		const copy = (text, done) => attempt(async () => {
			await navigator.clipboard.writeText(text);
			ui.toast({ message: done });
		});
		return {
			archive,
			attempt,
			copy,
			edit,
			reply,
			startChat,
			tell,
			wait
		};
	}
	function useNames() {
		const { state } = usePage();
		const { person } = useMembers();
		return {
			lane: (task) => laneFor(state.lanes, task).name,
			label: (id) => state.labels.find((label) => label.id === id)?.name ?? "a deleted label",
			module: (id) => state.modules.find((module) => module.id === id)?.name ?? "a deleted module",
			person: (pubkey) => person(pubkey).name,
			task: (id) => {
				const task = state.tasks.find((other) => other.id === id);
				return task ? `#${task.number} ${task.title}` : "a deleted task";
			}
		};
	}

// src/ui/popover.tsx
/** Menus of our own triggers. They sit in the browser's top layer (the
	* `popover` attribute), so nothing clips them, in a dialog neither. */
	const GAP = 4;
	const EDGE = 8;
	function Popup({ align = "start", anchor, children, label, onClose }) {
		const popup = react$1.useRef(null);
		const close = react$1.useRef(onClose);
		close.current = onClose;
		react$1.useLayoutEffect(() => {
			const element = popup.current;
			if (!element) return;
			element.showPopover();
			const place = () => {
				const box = anchor instanceof HTMLElement ? anchor.getBoundingClientRect() : {
					left: anchor.x,
					right: anchor.x,
					top: anchor.y,
					bottom: anchor.y
				};
				const { offsetHeight: height, offsetWidth: width } = element;
				const below = box.bottom + GAP;
				const above = box.top - GAP - height;
				const fits = below + height <= innerHeight - EDGE || above < EDGE;
				const top = Math.min(fits ? below : above, innerHeight - EDGE - height);
				const start = align === "end" ? box.right - width : box.left;
				const left = Math.min(start, innerWidth - EDGE - width);
				element.style.top = `${Math.max(EDGE, top)}px`;
				element.style.left = `${Math.max(EDGE, left)}px`;
			};
			place();
			const resized = new ResizeObserver(place);
			resized.observe(element);
			const focus = () => (element.querySelector("input, [role^=menuitem], [data-day][tabindex='0']") ?? element).focus({ preventScroll: true });
			focus();
			const kept = new MutationObserver(() => {
				if (document.activeElement === document.body) focus();
			});
			kept.observe(element, {
				childList: true,
				subtree: true
			});
			const escaped = (event) => {
				if (event.key !== "Escape") return;
				event.stopPropagation();
				event.preventDefault();
				close.current(true);
			};
			const outside = ({ target }) => {
				if (!(target instanceof Node) || element.contains(target)) return;
				if (anchor instanceof HTMLElement && anchor.contains(target)) return;
				close.current(false);
			};
			const scrolled = (event) => {
				if (!(anchor instanceof HTMLElement)) return outside(event);
				place();
			};
			document.addEventListener("keydown", escaped, true);
			document.addEventListener("pointerdown", outside, true);
			document.addEventListener("scroll", scrolled, true);
			window.addEventListener("resize", place);
			return () => {
				kept.disconnect();
				resized.disconnect();
				document.removeEventListener("keydown", escaped, true);
				document.removeEventListener("pointerdown", outside, true);
				document.removeEventListener("scroll", scrolled, true);
				window.removeEventListener("resize", place);
			};
		}, [align, anchor]);
		const keys = (event) => {
			const step = {
				ArrowDown: 1,
				ArrowUp: -1
			}[event.key];
			if (!step) return;
			const items = [...event.currentTarget.querySelectorAll("input:not([type=date]), [role^=menuitem]")];
			items[(items.indexOf(document.activeElement) + step + items.length) % items.length]?.focus();
			event.preventDefault();
		};
		return /* @__PURE__ */ react$1.createElement("div", {
			"aria-label": label,
			className: "cht-menu",
			onKeyDown: keys,
			popover: "manual",
			ref: popup,
			role: "menu",
			tabIndex: -1
		}, children);
	}
	const CloseMenu = react$1.createContext(() => {});
	const useCloseMenu = () => react$1.useContext(CloseMenu);
	function Menu({ align, children, className, disabled, hint = false, label, trigger }) {
		const [open, setOpen] = react$1.useState(false);
		const button = react$1.useRef(null);
		const close = react$1.useCallback((refocus = true) => {
			setOpen(false);
			if (refocus) button.current?.focus({ preventScroll: true });
		}, []);
		const opener = /* @__PURE__ */ react$1.createElement("button", {
			"aria-expanded": open,
			"aria-haspopup": "menu",
			"aria-label": label,
			className,
			disabled,
			onClick: () => setOpen(!open),
			ref: button,
			type: "button"
		}, trigger);
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, hint ? /* @__PURE__ */ react$1.createElement(Hint, {
			below: true,
			text: label
		}, opener) : opener, open && button.current ? /* @__PURE__ */ react$1.createElement(CloseMenu.Provider, { value: close }, /* @__PURE__ */ react$1.createElement(Popup, {
			align,
			anchor: button.current,
			label,
			onClose: close
		}, children)) : null);
	}
	/** A right click's menu; `at` is where, until `onClose`. */
	function ContextMenu({ at, children, label, onClose }) {
		return /* @__PURE__ */ react$1.createElement(CloseMenu.Provider, { value: onClose }, /* @__PURE__ */ react$1.createElement(Popup, {
			anchor: at,
			label,
			onClose
		}, children));
	}
	function MenuItem({ checked, children, icon, keepOpen, more, onSelect, tone, trailing }) {
		const close = useCloseMenu();
		return /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-item",
			"data-tone": tone
		}, /* @__PURE__ */ react$1.createElement("button", {
			...checked === void 0 ? {} : { "aria-checked": checked },
			onClick: () => {
				if (!keepOpen && !more) close();
				onSelect();
			},
			role: checked === void 0 ? "menuitem" : "menuitemcheckbox",
			type: "button"
		}, icon ? /* @__PURE__ */ react$1.createElement(Icon, { name: icon }) : null, children, more ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-more" }, "›") : null, checked ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-more" }, /* @__PURE__ */ react$1.createElement(Icon, { name: "check" })) : null), trailing);
	}
	const MenuLine = () => /* @__PURE__ */ react$1.createElement("hr", { className: "cht-rule" });
	const MenuTitle = ({ children }) => /* @__PURE__ */ react$1.createElement("div", { className: "cht-caption" }, children);

// src/ui/Lanes.tsx
/** A lane's heading and what those who may do with it. */
	function LaneHead({ count, lane, onAdd, onDialog }) {
		const { board, state } = usePage();
		const { attempt } = useChanges();
		const { lanes } = state.lanes;
		const at = lanes.findIndex(({ id }) => id === lane.id);
		const move = (before) => void attempt(() => board.editLanes({
			move: lane.id,
			...before ? { before: before.id } : {}
		}));
		return /* @__PURE__ */ react$1.createElement("header", { className: "cht-lane-head" }, /* @__PURE__ */ react$1.createElement(LaneMark, {
			size: 18,
			type: lane.type
		}), /* @__PURE__ */ react$1.createElement("h3", { className: "cht-cut" }, lane.name), /* @__PURE__ */ react$1.createElement("span", { className: "cht-count" }, count), /* @__PURE__ */ react$1.createElement("span", { className: "cht-space" }), onAdd ? /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": `New task in ${lane.name}`,
			className: "cht-small-tool",
			onClick: onAdd,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "plus",
			size: 14
		})) : null, board.can("changeLanes") ? /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-small-tool",
			label: `${lane.name} lane`,
			trigger: /* @__PURE__ */ react$1.createElement(Icon, {
				name: "dots",
				size: 14
			})
		}, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "pencil",
			onSelect: () => onDialog({
				kind: "edit",
				lane
			})
		}, "Edit lane"), at > 0 ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "back",
			onSelect: () => move(lanes[at - 1])
		}, "Move left") : null, at < lanes.length - 1 ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "forward",
			onSelect: () => move(lanes[at + 2])
		}, "Move right") : null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "plus",
			onSelect: () => onDialog({ kind: "add" })
		}, "Add lane"), /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "trash",
			onSelect: () => onDialog({
				kind: "delete",
				lane
			}),
			tone: "danger"
		}, "Delete lane")) : null);
	}
	function EditLane({ lane, onClose }) {
		const { board, ui } = usePage();
		const { attempt } = useChanges();
		const [name, setName] = react$1.useState(lane?.name ?? "");
		const [type, setType] = react$1.useState(lane?.type ?? "doing");
		const [saving, setSaving] = react$1.useState(false);
		const save = async () => {
			setSaving(true);
			const saved = await attempt(async () => {
				if (!lane) return board.editLanes({ add: {
					id: crypto.randomUUID(),
					name: name.trim(),
					type
				} });
				if (name.trim() !== lane.name) await board.editLanes({
					rename: lane.id,
					name
				});
				if (type !== lane.type) await board.editLanes({
					retype: lane.id,
					type
				});
			});
			setSaving(false);
			if (saved) onClose();
		};
		return /* @__PURE__ */ react$1.createElement(ui.Dialog, {
			actions: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(ui.Button, {
				onClick: onClose,
				variant: "subtle"
			}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
				disabled: !name.trim(),
				loading: saving,
				onClick: () => void save(),
				variant: "prominent"
			}, lane ? "Save" : "Add lane")),
			dismissOnOutsideClick: false,
			onOpenChange: (open) => open || onClose(),
			open: true,
			size: "compact",
			title: lane ? "Edit lane" : "Add lane"
		}, /* @__PURE__ */ react$1.createElement("form", {
			className: "cht cht-form",
			onSubmit: (event) => {
				event.preventDefault();
				if (name.trim() && !saving) save();
			}
		}, /* @__PURE__ */ react$1.createElement(ui.Input, {
			"aria-label": "Name",
			maxLength: 80,
			onValueChange: setName,
			placeholder: "Name",
			value: name
		}), /* @__PURE__ */ react$1.createElement(MenuTitle, null, "Type"), /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-types",
			role: "radiogroup"
		}, LANE_TYPES.map((each) => /* @__PURE__ */ react$1.createElement("label", { key: each }, /* @__PURE__ */ react$1.createElement("input", {
			checked: each === type,
			name: "cht-lane-type",
			onChange: () => setType(each),
			type: "radio"
		}), /* @__PURE__ */ react$1.createElement(LaneMark, { type: each }), LANE_TYPE_NAME[each]))), /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "Type sets the lane icon and whether tasks count as finished.")));
	}
	function DeleteLane({ lane, onClose }) {
		const { board, state, ui } = usePage();
		const { attempt } = useChanges();
		const others = state.lanes.lanes.filter(({ id }) => id !== lane.id);
		const [to, setTo] = react$1.useState((others.find(({ type }) => type === lane.type) ?? others[0])?.id ?? "");
		const [pending, setPending] = react$1.useState(false);
		const remove = async () => {
			setPending(true);
			const done = await attempt(() => board.editLanes({
				remove: lane.id,
				tasksTo: to
			}));
			setPending(false);
			if (done) onClose();
		};
		return /* @__PURE__ */ react$1.createElement(ui.AlertDialog, {
			actions: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(ui.Button, {
				disabled: pending,
				onClick: onClose,
				variant: "subtle"
			}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
				loading: pending,
				onClick: () => void remove(),
				variant: "destructive"
			}, "Delete")),
			description: "Its tasks move to another lane.",
			onOpenChange: (open) => open || onClose(),
			open: true,
			pending,
			title: `Delete ${lane.name}?`
		}, /* @__PURE__ */ react$1.createElement(ui.Select, {
			label: "Move its tasks to",
			onValueChange: setTo,
			options: others.map(({ id, name }) => ({
				value: id,
				label: name
			})),
			value: to,
			variant: "field"
		}));
	}
	function LaneDialogs({ dialog, onClose }) {
		if (!dialog) return null;
		if (dialog.kind === "add") return /* @__PURE__ */ react$1.createElement(EditLane, { onClose });
		return dialog.kind === "edit" ? /* @__PURE__ */ react$1.createElement(EditLane, {
			lane: dialog.lane,
			onClose
		}) : /* @__PURE__ */ react$1.createElement(DeleteLane, {
			lane: dialog.lane,
			onClose
		});
	}

// src/ui/parts.tsx
/** Small pieces several pages show. */
	const TINTS = [
		"blue",
		"green",
		"yellow",
		"purple",
		"orange",
		"teal",
		"indigo"
	];
	const tintOf = (pubkey) => TINTS[Number.parseInt(pubkey.slice(0, 6), 16) % TINTS.length];
	function Face({ hint = false, person }) {
		const { agent, name, picture, pubkey } = person;
		const [broken, setBroken] = react$1.useState();
		const face = /* @__PURE__ */ react$1.createElement("span", {
			"aria-hidden": "true",
			className: "cht-face",
			"data-agent": agent || void 0,
			"data-color": tintOf(pubkey)
		}, picture && picture !== broken ? /* @__PURE__ */ react$1.createElement("img", {
			alt: "",
			onError: () => setBroken(picture),
			src: picture
		}) : name.charAt(0).toUpperCase());
		return hint ? /* @__PURE__ */ react$1.createElement(Hint, { text: name }, face) : face;
	}
	function Faces({ pubkeys }) {
		const { person } = useMembers();
		if (!pubkeys.length) return null;
		const names = pubkeys.map((pubkey) => person(pubkey).name).join(", ");
		return /* @__PURE__ */ react$1.createElement("span", {
			"aria-label": `Assigned to ${names}`,
			className: "cht-faces",
			role: "img"
		}, pubkeys.slice(0, 3).map((pubkey) => /* @__PURE__ */ react$1.createElement(Face, {
			hint: true,
			key: pubkey,
			person: person(pubkey)
		})), pubkeys.length > 3 ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-face" }, "+", pubkeys.length - 3) : null);
	}
	const LabelDot = ({ color }) => /* @__PURE__ */ react$1.createElement("i", {
		className: "cht-dot",
		"data-color": color
	});
	function DueChip({ task }) {
		const { state, today } = usePage();
		if (!task.due) return null;
		const late = task.due <= today && isUnfinished(laneFor(state.lanes, task));
		return /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			"data-late": late || void 0
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "calendar",
			size: 12
		}), dayLabel(task.due, today));
	}
	/** Whether `task` can't go on without the viewer. */
	function useWaitsForMe() {
		const { state, viewer } = usePage();
		return (task) => task.waiting?.person === viewer && isWaiting(task, state.lanes);
	}
	const isWaiting = (task, lanes) => !!task.waiting && !task.archived && isUnfinished(laneFor(lanes, task));
	/** What `task` waits for, as the viewer reads it. */
	function Waits({ children, task }) {
		const { state, viewer } = usePage();
		const { person } = useMembers();
		const { waiting } = task;
		if (!waiting || !isWaiting(task, state.lanes)) return null;
		const asker = waiting.by && waiting.by !== viewer ? ` · ${person(waiting.by).name}` : "";
		return children(waiting.person === viewer ? `Waiting for you${asker}` : waiting.person ? `Waiting for ${person(waiting.person).name}` : "Waiting", waiting.reason);
	}
	/** The same on one line, or an icon where there is no room for it. */
	const WaitsLine = ({ task }) => /* @__PURE__ */ react$1.createElement(Waits, { task }, (title, reason) => /* @__PURE__ */ react$1.createElement(Hint, { text: `${title}: ${reason}` }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-waits-line" }, /* @__PURE__ */ react$1.createElement(Icon, {
		name: "hourglass",
		size: 14
	}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, title, ": ", reason))));
	function Chips({ hidden = [], task }) {
		const { blocked, state } = usePage();
		const shows = (field) => !hidden.includes(field);
		const labels = state.labels.filter(({ id }) => shows("labels") && task.labels.includes(id));
		const module = state.modules.find(({ id }) => shows("module") && id === task.module);
		const [first] = labels;
		const due = shows("due") && !!task.due;
		const waits = blocked.has(task.id);
		if (!due && !labels.length && !module && !waits) return null;
		return /* @__PURE__ */ react$1.createElement("span", { className: "cht-chips" }, waits ? /* @__PURE__ */ react$1.createElement(Hint, { text: "Blocked by an unfinished task" }, /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			"data-blocked": true
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "hand",
			size: 12
		}), /* @__PURE__ */ react$1.createElement("span", null, "Blocked"))) : null, due ? /* @__PURE__ */ react$1.createElement(DueChip, { task }) : null, first && labels.length > 2 ? /* @__PURE__ */ react$1.createElement(Hint, { text: labels.map(({ name }) => name).join(", ") }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-chip" }, /* @__PURE__ */ react$1.createElement(LabelDot, { color: first.color }), labels.length, " labels")) : labels.map((label) => /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			key: label.id
		}, /* @__PURE__ */ react$1.createElement(LabelDot, { color: label.color }), label.name)), module ? /* @__PURE__ */ react$1.createElement(Hint, { text: module.description }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-chip" }, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "module",
			size: 12
		}), module.name)) : null);
	}

// src/ui/view.ts
/** How a channel's tasks are shown: filters for as long as the app runs, the
	* display options on this device. */
	/** Where the app shows the tab: in the centre or beside the conversation. */
	const PANES = ["main", "side"];
	const CARD_FIELDS = [
		"number",
		"priority",
		"assignees",
		"due",
		"labels",
		"module"
	];
	/** Days since they were finished that tasks stay in finished lanes. */
	const DONE_DAYS = {
		week: 7,
		month: 30,
		all: void 0
	};
	const DONE_NAME = {
		week: "Last 7 days",
		month: "Last 30 days",
		all: "All tasks"
	};
	const DENSITIES = ["comfortable", "compact"];
	const KEY = `${PLUGIN_ID}.display`;
	const listeners = /* @__PURE__ */ new Set();
	const views = /* @__PURE__ */ new Map();
	const FRESH = {
		filters: NO_FILTERS,
		search: void 0
	};
	const DEFAULTS = {
		layout: "kanban",
		overview: false,
		hiddenLanes: [],
		hiddenFields: [],
		swimlanes: "none",
		density: "comfortable",
		doneWindow: "month",
		filters: false,
		pane: "main"
	};
	function stored() {
		try {
			const kept = JSON.parse(localStorage.getItem(KEY) ?? "{}");
			const one = (key, values) => values.includes(kept[key]) ? kept[key] : DEFAULTS[key];
			const some = (key, values) => values.filter((value) => kept[key]?.includes?.(value));
			return {
				layout: one("layout", ["kanban", "list"]),
				overview: one("overview", [true, false]),
				hiddenLanes: some("hiddenLanes", LANE_TYPES),
				hiddenFields: some("hiddenFields", CARD_FIELDS),
				swimlanes: one("swimlanes", SWIMLANES),
				density: one("density", DENSITIES),
				doneWindow: one("doneWindow", Object.keys(DONE_DAYS)),
				filters: one("filters", [true, false]),
				pane: one("pane", PANES)
			};
		} catch {
			return DEFAULTS;
		}
	}
	let display;
	const changed = () => {
		for (const listener of [...listeners]) listener();
	};
	const subscribe = (listener) => {
		listeners.add(listener);
		return () => void listeners.delete(listener);
	};
	const displayNow = () => {
		display ??= stored();
		return display;
	};
	function setDisplay(change) {
		display = {
			...displayNow(),
			...change
		};
		try {
			localStorage.setItem(KEY, JSON.stringify(display));
		} catch {}
		changed();
	}
	const useDisplay = () => [react$1.useSyncExternalStore(subscribe, displayNow), setDisplay];
	function useView(channel) {
		const now = react$1.useSyncExternalStore(subscribe, () => views.get(channel) ?? FRESH);
		const set = (change) => {
			views.set(channel, {
				...views.get(channel) ?? FRESH,
				...change
			});
			changed();
		};
		return [now, set];
	}

// src/ui/Board.tsx
/** The tasks themselves: lanes side by side, or one list by lane. */
	/** A press opens the task, or closes it again; a double press renames it. */
	const presses = (toggle, rename) => ({
		onClick: toggle,
		onDoubleClick: rename,
		onKeyDown: (event) => {
			if (event.key !== "Enter" && event.key !== " ") return;
			if (event.target !== event.currentTarget) return;
			event.preventDefault();
			toggle();
		},
		role: "button",
		tabIndex: 0
	});
	function Title$1({ onRenamed, task }) {
		const { state } = usePage();
		const { edit } = useChanges();
		const { type } = laneFor(state.lanes, task);
		if (!onRenamed) return /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-title",
			"data-done": type === "done" || type === "canceled" || void 0
		}, task.title);
		const save = (text) => {
			const title = text.trim();
			if (title && title !== task.title) edit(task, { title });
			onRenamed();
		};
		return /* @__PURE__ */ react$1.createElement("textarea", {
			"aria-label": "Task title",
			autoFocus: true,
			className: "cht-input cht-rename",
			defaultValue: task.title,
			onBlur: (event) => save(event.currentTarget.value),
			onClick: (event) => event.stopPropagation(),
			onDoubleClick: (event) => event.stopPropagation(),
			onFocus: (event) => event.currentTarget.select(),
			onKeyDown: (event) => {
				if (event.nativeEvent.isComposing) return;
				const field = event.currentTarget;
				onEscape(() => {
					field.value = task.title;
					onRenamed();
				})(event);
				if (event.key !== "Enter") return;
				event.preventDefault();
				save(field.value);
			},
			rows: 2
		});
	}
	const TaskId = ({ hidden = [], task }) => /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, /* @__PURE__ */ react$1.createElement(KindTile, { kind: task.kind }), task.number && !hidden.includes("number") ? `#${task.number}` : null, hidden.includes("priority") ? null : /* @__PURE__ */ react$1.createElement(PriorityMark, {
		priority: task.priority,
		size: 12
	}));
	function CardBody({ onRenamed, task }) {
		const [{ hiddenFields }] = useDisplay();
		const shows = (field) => !hiddenFields.includes(field);
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement("span", { className: "cht-top" }, /* @__PURE__ */ react$1.createElement(TaskId, {
			hidden: hiddenFields,
			task
		}), shows("assignees") ? /* @__PURE__ */ react$1.createElement(Faces, { pubkeys: task.assignees }) : null), /* @__PURE__ */ react$1.createElement(Title$1, {
			...onRenamed ? { onRenamed } : {},
			task
		}), /* @__PURE__ */ react$1.createElement(Waits, { task }, (title, reason) => /* @__PURE__ */ react$1.createElement("span", { className: "cht-waits" }, /* @__PURE__ */ react$1.createElement("strong", null, title), /* @__PURE__ */ react$1.createElement("span", null, reason))), /* @__PURE__ */ react$1.createElement(Chips, {
			hidden: hiddenFields,
			task
		}));
	}
	/** How many a finished lane leaves out, and why. */
	function Older({ count }) {
		const [{ doneWindow }] = useDisplay();
		return count ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-older" }, count, " older hidden · ", DONE_NAME[doneWindow].toLowerCase(), " shown") : null;
	}
	function Card({ cell, hidden, movable, onRename, renaming, selected, task }) {
		const { openTask } = usePage();
		const waitsForMe = useWaitsForMe();
		const { isDragging, listeners, setNodeRef } = useDraggable({
			id: `${cell} ${task.id}`,
			data: {
				cell,
				task
			},
			disabled: !movable || renaming
		});
		return /* @__PURE__ */ react$1.createElement("div", {
			...listeners,
			...presses(() => openTask(selected ? void 0 : task.id), movable ? () => onRename(task.id) : void 0),
			className: "cht-card",
			"data-dragged": isDragging || void 0,
			"data-hidden": isDragging && hidden || void 0,
			"data-selected": selected || void 0,
			"data-task": task.id,
			"data-waiting": waitsForMe(task) || void 0,
			ref: setNodeRef
		}, /* @__PURE__ */ react$1.createElement(CardBody, {
			...renaming ? { onRenamed: () => onRename(void 0) } : {},
			task
		}));
	}
	function AddTask({ lane, onClose }) {
		const { board } = usePage();
		const { attempt } = useChanges();
		const [title, setTitle] = react$1.useState("");
		const add = async () => {
			if (!title.trim()) return onClose();
			setTitle("");
			if (!await attempt(() => board.addTask({
				title,
				lane: lane.id
			}))) setTitle((typed) => typed || title);
		};
		return /* @__PURE__ */ react$1.createElement("input", {
			"aria-label": `New task in ${lane.name}`,
			autoFocus: true,
			className: "cht-input",
			onBlur: () => {
				if (title.trim()) add();
				onClose();
			},
			onChange: (event) => setTitle(event.target.value),
			onKeyDown: (event) => {
				if (event.key === "Enter") add();
				onEscape(() => {
					setTitle("");
					onClose();
				})(event);
			},
			placeholder: "Title, then Enter",
			value: title
		});
	}
	const cellsOf = (columns, swimlane) => columns.map((column) => ({
		id: `${column.lane.id}/${swimlane?.key ?? ""}`,
		column,
		...swimlane ? { swimlane } : {},
		shown: swimlane ? column.shown.filter(swimlane.has) : column.shown
	}));
	/** Where the dragged card would land: the cell under the pointer, or the
	* nearest one between two, and the slot among its other cards. */
	function useDrop(board, drag) {
		const [drop, setDrop] = react$1.useState(null);
		react$1.useEffect(() => {
			const root = board.current;
			if (!drag || !root) return;
			let pointer;
			const find = () => {
				if (!pointer) return null;
				const { x, y } = pointer;
				const edge = root.getBoundingClientRect();
				if (x < edge.left || x > edge.right || y < edge.top || y > edge.bottom) return null;
				const [nearest] = [...root.querySelectorAll("[data-cell]")].map((cell) => {
					const box = cell.getBoundingClientRect();
					return {
						cell,
						away: Math.max(box.left - x, 0, x - box.right) + Math.max(box.top - y, 0, y - box.bottom)
					};
				}).sort((a, b) => a.away - b.away);
				const id = nearest?.cell.dataset.cell;
				if (!nearest || !id) return null;
				const cards = [...nearest.cell.querySelectorAll("[data-task]:not([data-dragged])")];
				const slot = cards.findIndex((card) => {
					const box = card.getBoundingClientRect();
					return y < box.top + box.height / 2;
				});
				return {
					cell: id,
					slot: slot < 0 ? cards.length : slot
				};
			};
			const place = () => setDrop((was) => {
				const next = find();
				return was?.cell === next?.cell && was?.slot === next?.slot ? was : next;
			});
			const move = ({ clientX, clientY }) => {
				pointer = {
					x: clientX,
					y: clientY
				};
				place();
			};
			window.addEventListener("pointermove", move, true);
			root.addEventListener("scroll", place, true);
			return () => {
				window.removeEventListener("pointermove", move, true);
				root.removeEventListener("scroll", place, true);
				setDrop(null);
			};
		}, [board, drag]);
		return drop;
	}
	function Kanban({ columns, narrowed, onDialog, onRename, renaming, selected }) {
		const { board, state } = usePage();
		const { edit } = useChanges();
		const [{ density, swimlanes: by }] = useDisplay();
		const [adding, setAdding] = react$1.useState();
		const [folded, setFolded] = react$1.useState([]);
		const [drag, setDrag] = react$1.useState(null);
		const root = react$1.useRef(null);
		const drop = useDrop(root, drag);
		react$1.useLayoutEffect(() => {
			const board = root.current;
			const work = board?.parentElement;
			if (!board || !work) return;
			const measure = () => work.style.setProperty("--cht-scrollbar", `${board.offsetHeight - board.clientHeight}px`);
			measure();
			const resized = new ResizeObserver(measure);
			resized.observe(board);
			return () => {
				resized.disconnect();
				work.style.removeProperty("--cht-scrollbar");
			};
		}, []);
		const sensors = useSensors(useSensor(MouseSensor, { activationConstraint: { distance: 4 } }), useSensor(TouchSensor, { activationConstraint: {
			delay: 250,
			tolerance: 6
		} }));
		const mayAdd = board.can("addTasks");
		const mayMove = board.can("editTasks");
		const modules = state.modules.filter(({ archived, id }) => !archived || columns.some(({ shown }) => shown.some(({ module }) => module === id)));
		const rows = swimlanesOf(by, modules, state.labels).map((swimlane) => ({
			swimlane,
			cells: cellsOf(columns, swimlane)
		}));
		const cells = rows.length ? rows.flatMap((row) => row.cells) : cellsOf(columns);
		const land = () => {
			setDrag(null);
			const to = cells.find(({ id }) => id === drop?.cell);
			const from = cells.find(({ id }) => id === drag?.from);
			if (!drag || !drop || !to) return;
			const { task } = drag;
			if (to.shown.findIndex(({ id }) => id === task.id) === drop.slot && to.id === drag.from) return;
			const without = (tasks) => tasks.filter(({ id }) => id !== task.id);
			edit(task, {
				lane: to.column.lane.id,
				order: orderAt(drop.slot, without(to.shown), without(to.column.all)),
				...to.swimlane && from?.swimlane && to.swimlane.key !== from.swimlane.key ? to.swimlane.take(task, from.swimlane) : {}
			});
		};
		const cards = ({ id: cell, shown }) => {
			const slot = drop?.cell === cell ? drop.slot : void 0;
			const others = shown.filter(({ id }) => id !== drag?.task.id);
			const gap = /* @__PURE__ */ react$1.createElement("div", {
				className: "cht-gap",
				style: { height: drag?.height }
			});
			return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, shown.map((task) => /* @__PURE__ */ react$1.createElement(react$1.Fragment, { key: task.id }, slot !== void 0 && others[slot]?.id === task.id ? gap : null, /* @__PURE__ */ react$1.createElement(Card, {
				cell,
				hidden: !!drop,
				movable: mayMove && !task.newer,
				onRename,
				renaming: task.id === renaming,
				selected: task.id === selected,
				task
			}))), slot !== void 0 && slot >= others.length ? gap : null, !shown.length && slot === void 0 ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-empty" }, rows.length ? "Empty" : narrowed ? "No matching tasks" : mayMove ? "Drop tasks here" : "No tasks") : null);
		};
		const head = ({ lane, shown }) => /* @__PURE__ */ react$1.createElement(LaneHead, {
			count: shown.length,
			lane,
			onDialog,
			...mayAdd ? { onAdd: () => setAdding(lane.id) } : {}
		});
		const addLane = board.can("changeLanes") ? /* @__PURE__ */ react$1.createElement(Hint, { text: "Add lane" }, /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Add lane",
			className: "cht-tool cht-add-lane",
			onClick: () => onDialog({ kind: "add" }),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "plus" }))) : null;
		return /* @__PURE__ */ react$1.createElement(DndContext, {
			autoScroll: { threshold: {
				x: .1,
				y: .15
			} },
			onDragCancel: () => setDrag(null),
			onDragEnd: land,
			onDragStart: ({ active, activatorEvent }) => {
				const { cell, task } = active.data.current;
				const box = activatorEvent.target.closest("[data-task]")?.getBoundingClientRect();
				if (box) setDrag({
					task,
					from: cell,
					width: box.width,
					height: box.height
				});
			},
			sensors
		}, /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-board",
			"data-density": density,
			"data-swimlanes": rows.length ? "" : void 0,
			ref: root
		}, rows.length ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-swimlanes" }, /* @__PURE__ */ react$1.createElement("div", { className: "cht-swimlane-heads" }, /* @__PURE__ */ react$1.createElement("div", { className: "cht-cells" }, columns.map((column) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-lane",
			"data-lane": column.lane.type,
			key: column.lane.id
		}, head(column))), addLane), columns.some(({ lane }) => lane.id === adding) ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-cells" }, columns.map(({ lane }) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-cell",
			key: lane.id
		}, lane.id === adding ? /* @__PURE__ */ react$1.createElement(AddTask, {
			lane,
			onClose: () => setAdding(void 0)
		}) : null))) : null), rows.map(({ cells, swimlane: { key } }) => /* @__PURE__ */ react$1.createElement(SwimlaneRow, {
			by,
			count: new Set(cells.flatMap(({ shown }) => shown.map(({ id }) => id))).size,
			folded: folded.includes(key),
			id: key,
			key,
			onFold: () => setFolded(toggled(folded, key))
		}, cells.map((cell) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-cell",
			"data-cell": cell.id,
			key: cell.id
		}, cards(cell))))), columns.some(({ older }) => older) ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-cells" }, columns.map(({ lane, older }) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-cell",
			key: lane.id
		}, /* @__PURE__ */ react$1.createElement(Older, { count: older })))) : null) : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, cells.map((cell) => {
			const { lane, older } = cell.column;
			return /* @__PURE__ */ react$1.createElement("section", {
				"aria-label": lane.name,
				className: "cht-lane",
				"data-lane": lane.type,
				key: lane.id
			}, head(cell.column), /* @__PURE__ */ react$1.createElement("div", {
				className: "cht-cards",
				"data-cell": cell.id
			}, cards(cell), adding === lane.id ? /* @__PURE__ */ react$1.createElement(AddTask, {
				lane,
				onClose: () => setAdding(void 0)
			}) : mayAdd ? /* @__PURE__ */ react$1.createElement("button", {
				className: "cht-add",
				onClick: () => setAdding(lane.id),
				type: "button"
			}, /* @__PURE__ */ react$1.createElement(Icon, { name: "plus" }), "New task") : null, /* @__PURE__ */ react$1.createElement(Older, { count: older })));
		}), addLane)), /* @__PURE__ */ react$1.createElement(DragOverlay, { dropAnimation: null }, drag ? /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-card cht-lifted",
			"data-density": density,
			style: { width: drag.width }
		}, /* @__PURE__ */ react$1.createElement(CardBody, { task: drag.task })) : null));
	}
	/** What a swimlane is for, as elsewhere a module, priority or label shows. */
	function SwimlaneName({ by, id }) {
		const { labels, modules } = usePage().state;
		if (by === "priority") {
			const priority = id;
			return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(PriorityMark, { priority }), PRIORITY_NAME[priority]);
		}
		if (by === "module") return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, { name: "module" }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, modules.find((module) => module.id === id)?.name ?? "No module"));
		const label = labels.find((one) => one.id === id);
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, label ? /* @__PURE__ */ react$1.createElement(LabelDot, { color: label.color }) : /* @__PURE__ */ react$1.createElement(Icon, { name: "tag" }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, label?.name ?? "No label"));
	}
	function SwimlaneRow({ by, children, count, folded, id, onFold }) {
		return /* @__PURE__ */ react$1.createElement("section", { className: "cht-swimlane" }, /* @__PURE__ */ react$1.createElement("button", {
			"aria-expanded": !folded,
			className: "cht-swimlane-name",
			onClick: onFold,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: folded ? "forward" : "caret",
			size: 14
		}), /* @__PURE__ */ react$1.createElement(SwimlaneName, {
			by,
			id
		}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-count" }, count === 1 ? "1 task" : `${count} tasks`)), folded ? null : /* @__PURE__ */ react$1.createElement("div", { className: "cht-cells" }, children));
	}
	function List({ columns, onDialog, onRename, renaming, selected }) {
		const { board, openTask } = usePage();
		const [adding, setAdding] = react$1.useState();
		const [{ density }] = useDisplay();
		const waitsForMe = useWaitsForMe();
		const mayAdd = board.can("addTasks");
		return /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-list",
			"data-density": density
		}, columns.map(({ lane, older, shown }) => /* @__PURE__ */ react$1.createElement("section", {
			"aria-label": lane.name,
			"data-lane": lane.type,
			key: lane.id
		}, /* @__PURE__ */ react$1.createElement(LaneHead, {
			count: shown.length,
			lane,
			onDialog,
			...mayAdd ? { onAdd: () => setAdding(lane.id) } : {}
		}), shown.map((task) => /* @__PURE__ */ react$1.createElement("div", {
			...presses(() => openTask(task.id === selected ? void 0 : task.id), board.can("editTasks") && !task.newer ? () => onRename(task.id) : void 0),
			className: "cht-task-row",
			"data-selected": task.id === selected || void 0,
			"data-task": task.id,
			"data-waiting": waitsForMe(task) || void 0,
			key: task.id
		}, /* @__PURE__ */ react$1.createElement(TaskId, { task }), /* @__PURE__ */ react$1.createElement(Title$1, {
			...task.id === renaming ? { onRenamed: () => onRename(void 0) } : {},
			task
		}), /* @__PURE__ */ react$1.createElement(WaitsLine, { task }), /* @__PURE__ */ react$1.createElement(Chips, { task }), /* @__PURE__ */ react$1.createElement(Faces, { pubkeys: task.assignees }))), adding === lane.id ? /* @__PURE__ */ react$1.createElement(AddTask, {
			lane,
			onClose: () => setAdding(void 0)
		}) : null, /* @__PURE__ */ react$1.createElement(Older, { count: older }))));
	}

// src/ui/choices.tsx
/** What a task's fields can be set to, as the inside of a menu: the same in
	* the panel, a right click, New task and the filters. */
	function LaneChoices({ onChange, value }) {
		const { lanes } = usePage().state.lanes;
		return lanes.map((lane) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: lane.id === value,
			key: lane.id,
			onSelect: () => onChange(lane.id)
		}, /* @__PURE__ */ react$1.createElement(LaneMark, { type: lane.type }), lane.name));
	}
	const KindChoices = ({ keepOpen, onChoose, value }) => KINDS.map((kind) => /* @__PURE__ */ react$1.createElement(MenuItem, {
		checked: value.includes(kind),
		keepOpen: !!keepOpen,
		key: kind,
		onSelect: () => onChoose(kind)
	}, /* @__PURE__ */ react$1.createElement(KindMark, { kind }), KIND_NAME[kind]));
	const PriorityChoices = ({ keepOpen, onChoose, value }) => PRIORITIES.map((priority) => /* @__PURE__ */ react$1.createElement(MenuItem, {
		checked: value.includes(priority),
		keepOpen: !!keepOpen,
		key: priority,
		onSelect: () => onChoose(priority)
	}, /* @__PURE__ */ react$1.createElement(PriorityMark, { priority }), PRIORITY_NAME[priority]));
	const Search$1 = ({ className = "cht-input cht-search", onChange, onEnter, placeholder, value }) => /* @__PURE__ */ react$1.createElement("input", {
		"aria-label": placeholder,
		className,
		onChange: (event) => onChange(event.target.value),
		onKeyDown: (event) => {
			if (event.key !== "Enter") return;
			event.preventDefault();
			onEnter?.();
		},
		placeholder,
		value
	});
	const includes = (name, search) => name.toLowerCase().includes(search.trim().toLowerCase());
	/** The channel's people and agents. As a filter, "" stands for nobody. */
	function PeopleChoices({ filter, myself = filter ? "Me" : "Assign to me", onChange, value }) {
		const { viewer } = usePage();
		const { members } = useMembers();
		const [search, setSearch] = react$1.useState("");
		const found = members.filter(({ name }) => includes(name, search));
		const others = found.filter(({ pubkey }) => pubkey !== viewer);
		const me = members.find(({ pubkey }) => pubkey === viewer);
		const item = (person, text = person.name) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: value.includes(person.pubkey),
			keepOpen: true,
			key: person.pubkey,
			onSelect: () => onChange(toggled(value, person.pubkey))
		}, /* @__PURE__ */ react$1.createElement(Face, { person }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, text));
		const group = (title, people) => people.length ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, { key: title }, /* @__PURE__ */ react$1.createElement(MenuTitle, null, title), people.map((person) => item(person))) : null;
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Search$1, {
			onChange: setSearch,
			placeholder: "Search members",
			value: search
		}), me && found.includes(me) ? item(me, myself) : null, filter && !search ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: value.includes(""),
			icon: "user",
			keepOpen: true,
			onSelect: () => onChange(toggled(value, ""))
		}, "Unassigned") : null, others.length ? /* @__PURE__ */ react$1.createElement(MenuLine, null) : null, group("People", others.filter(({ agent }) => !agent)), group("Agents", others.filter(({ agent }) => agent)), found.length ? null : /* @__PURE__ */ react$1.createElement(MenuTitle, null, "No one by that name"));
	}
	/** Whoever was added is told in the channel once the menu closes, all in one
	* message, unless the box is ticked by then. */
	function AssignChoices({ task }) {
		const { ui } = usePage();
		const { edit, tell } = useChanges();
		const [quietly, setQuietly] = react$1.useState(false);
		const before = react$1.useRef(task.assignees);
		const latest = react$1.useRef(() => {});
		latest.current = () => {
			if (!quietly) tell(task, task.assignees.filter((one) => !before.current.includes(one)));
		};
		react$1.useEffect(() => () => latest.current(), []);
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(PeopleChoices, {
			onChange: (assignees) => void edit(task, { assignees }),
			value: task.assignees
		}), /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement("div", { className: "cht-box" }, /* @__PURE__ */ react$1.createElement(ui.Checkbox, {
			checked: quietly,
			label: QUIETLY,
			onCheckedChange: setQuietly
		})));
	}
	const QUIETLY = "Assign without notifying in channel";
	function EditNamed({ item, kind, onDone }) {
		const { board, state, ui } = usePage();
		const { attempt } = useChanges();
		const [name, setName] = react$1.useState(item.name);
		const module = "description" in item ? item : void 0;
		const [description, setDescription] = react$1.useState(module?.description ?? "");
		const [deleting, setDeleting] = react$1.useState(false);
		const uses = state.tasks.filter((task) => kind === "label" ? task.labels.includes(item.id) : task.module === item.id).length;
		const save = async () => {
			if (name.trim() === item.name && (!module || description.trim() === module.description) || await attempt(() => module ? board.editModule(item.id, {
				name,
				description: description.trim()
			}) : board.editLabel(item.id, { name }))) onDone();
		};
		const remove = () => attempt(() => kind === "label" ? board.deleteLabel(item.id) : board.deleteModule(item.id)).then((done) => done && onDone());
		if (deleting) return /* @__PURE__ */ react$1.createElement("div", { className: "cht-ask" }, /* @__PURE__ */ react$1.createElement("p", null, "Delete ", item.name, "?", " ", uses ? `${uses === 1 ? "1 task has" : `${uses} tasks have`} this ${kind}. ${uses === 1 ? "It stays" : "They stay"}, without it.` : "No task has it."), /* @__PURE__ */ react$1.createElement(ui.Button, {
			onClick: () => setDeleting(false),
			size: "sm",
			variant: "subtle"
		}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
			onClick: () => void remove(),
			size: "sm",
			variant: "destructive"
		}, "Delete"));
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "back",
			keepOpen: true,
			onSelect: onDone
		}, "Edit ", kind), /* @__PURE__ */ react$1.createElement(Search$1, {
			className: "cht-input",
			onChange: setName,
			onEnter: () => void save(),
			placeholder: "Name",
			value: name
		}), "color" in item ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-colors" }, COLORS.map((color) => /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": color,
			"aria-pressed": color === item.color,
			"data-color": color,
			key: color,
			onClick: () => void attempt(() => board.editLabel(item.id, { color })),
			type: "button"
		}))) : null, module ? /* @__PURE__ */ react$1.createElement("textarea", {
			"aria-label": "Description",
			className: "cht-input cht-description",
			onChange: (event) => setDescription(event.target.value),
			placeholder: "What this module delivers",
			rows: 3,
			value: description
		}) : null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "check",
			keepOpen: true,
			onSelect: () => void save()
		}, "Save"), module ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: module.archived ? "restore" : "archive",
			keepOpen: true,
			onSelect: () => void attempt(() => board.editModule(item.id, { archived: !module.archived })).then((done) => done && onDone())
		}, module.archived ? "Restore" : "Archive") : null, board.can("deleteLabels") ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "trash",
			keepOpen: true,
			onSelect: () => setDeleting(true),
			tone: "danger"
		}, "Delete ", kind) : null);
	}
	/** Labels or modules to pick from, and, for those who may, to make and edit.
	* `picking` alone, as in a filter, makes none. */
	function NamedChoices({ archived = [], items, kind, many, onChange, picking, value }) {
		const { board } = usePage();
		const { attempt } = useChanges();
		const close = useCloseMenu();
		const [search, setSearch] = react$1.useState("");
		const [editing, setEditing] = react$1.useState();
		const [away, setAway] = react$1.useState(false);
		const item = [...items, ...archived].find(({ id }) => id === editing);
		if (item) return /* @__PURE__ */ react$1.createElement(EditNamed, {
			item,
			kind,
			onDone: () => setEditing(void 0)
		});
		if (away && archived.length) return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "back",
			keepOpen: true,
			onSelect: () => setAway(false)
		}, "Archived modules"), /* @__PURE__ */ react$1.createElement(MenuLine, null), archived.map(({ id, name }) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			key: id,
			more: true,
			onSelect: () => setEditing(id)
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "module" }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, name))));
		const mayEdit = !picking && board.can("editLabels");
		const name = search.trim();
		const found = items.filter((one) => includes(one.name, search));
		const isNew = !!name && !items.some((one) => sameName(one.name, name));
		const choose = (id) => {
			if (many) return onChange(toggled(value, id));
			onChange(value.includes(id) ? [] : [id]);
			close();
		};
		const create = () => attempt(async () => {
			const id = await (kind === "label" ? board.addLabel(name) : board.addModule(name));
			setSearch("");
			if (!value.includes(id)) choose(id);
		});
		const enter = () => {
			const [first] = found;
			if (isNew && mayEdit) create();
			else if (first && name) choose(first.id);
		};
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Search$1, {
			onChange: setSearch,
			onEnter: enter,
			placeholder: mayEdit ? `Search or create a ${kind}` : `Search ${kind}s`,
			value: search
		}), !many && !name && (items.length || value.length) ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: !value.length,
			onSelect: () => {
				if (value.length) onChange([]);
			}
		}, "None") : null, found.map((one) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: value.includes(one.id),
			keepOpen: true,
			key: one.id,
			onSelect: () => choose(one.id),
			trailing: mayEdit ? /* @__PURE__ */ react$1.createElement("button", {
				"aria-label": `Edit ${one.name}`,
				className: "cht-edit",
				onClick: () => setEditing(one.id),
				type: "button"
			}, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "pencil",
				size: 14
			})) : null
		}, "color" in one ? /* @__PURE__ */ react$1.createElement(LabelDot, { color: one.color }) : /* @__PURE__ */ react$1.createElement(Icon, { name: "module" }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-named-text" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, one.name), "description" in one && (one.archived || one.description) ? /* @__PURE__ */ react$1.createElement("small", { className: "cht-cut" }, one.archived ? "Archived" : one.description) : null))), isNew && mayEdit ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "plus",
			keepOpen: true,
			onSelect: () => void create()
		}, "Create “", name, "”") : null, !found.length && !(isNew && mayEdit) ? /* @__PURE__ */ react$1.createElement(MenuTitle, null, items.length ? `No ${kind} by that name` : archived.length ? `All ${kind}s are archived` : `No ${kind}s yet`) : null, mayEdit && archived.length && !name ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "archive",
			more: true,
			onSelect: () => setAway(true)
		}, "Archived")) : null);
	}
	const LabelChoices = (props) => /* @__PURE__ */ react$1.createElement(NamedChoices, {
		items: usePage().state.labels,
		kind: "label",
		many: true,
		onChange: props.onChange,
		picking: !!props.picking,
		value: props.value
	});
	/** A task has one module; a filter can take several. Finished ones go last. */
	function ModuleChoices({ picking = false, ...props }) {
		const { state } = usePage();
		const finished = (module) => {
			const tasks = state.tasks.filter((task) => task.module === module.id && !task.archived);
			return tasks.length > 0 && tasks.every((task) => ["done", "canceled"].includes(laneFor(state.lanes, task).type));
		};
		const items = state.modules.filter(({ archived, id }) => !archived || props.value.includes(id)).sort((a, b) => Number(finished(a)) - Number(finished(b)));
		return /* @__PURE__ */ react$1.createElement(NamedChoices, {
			...props,
			archived: state.modules.filter((module) => !items.includes(module)),
			items,
			kind: "module",
			many: picking,
			picking
		});
	}
	const SOON = [
		["Today", 0],
		["Tomorrow", 1],
		["In a week", 7],
		["In two weeks", 14]
	];
	const DUE_NAME = {
		overdue: "Overdue",
		today: "Due today",
		week: "Next 7 days",
		none: "No due date"
	};
	/** When tasks are due, as a filter. */
	const DuePeriods = ({ onChange, value }) => DUES.map((due) => /* @__PURE__ */ react$1.createElement(MenuItem, {
		checked: value.includes(due),
		keepOpen: true,
		key: due,
		onSelect: () => onChange(toggled(value, due))
	}, DUE_NAME[due]));
	function DueChoices({ onChange, value }) {
		const { today } = usePage();
		const close = useCloseMenu();
		const choose = (day) => {
			close();
			if (day !== value) onChange(day);
		};
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-due" }, /* @__PURE__ */ react$1.createElement("div", { className: "cht-soon" }, SOON.map(([name, days]) => /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-control",
			key: name,
			onClick: () => choose(addDays(today, days)),
			type: "button"
		}, name))), /* @__PURE__ */ react$1.createElement(Calendar, {
			onChoose: choose,
			today,
			value
		}), value ? /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-plain",
			onClick: () => choose(void 0),
			type: "button"
		}, "No due date") : null);
	}
	const STEPS = {
		ArrowLeft: -1,
		ArrowRight: 1,
		ArrowUp: -7,
		ArrowDown: 7
	};
	/** A month of days; the arrow keys walk them, into the next month too. */
	function Calendar({ onChoose, today, value }) {
		const [at, setAt] = react$1.useState(value ?? today);
		const grid = react$1.useRef(null);
		const walked = react$1.useRef(false);
		react$1.useEffect(() => {
			if (!walked.current) return;
			walked.current = false;
			grid.current?.querySelector(`[data-day="${at}"]`)?.focus();
		}, [at]);
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-calendar" }, /* @__PURE__ */ react$1.createElement("header", null, /* @__PURE__ */ react$1.createElement("b", null, monthLabel(at)), /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Previous month",
			className: "cht-small-tool",
			onClick: () => setAt(addMonths(at, -1)),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "back" })), /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Next month",
			className: "cht-small-tool",
			onClick: () => setAt(addMonths(at, 1)),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "forward" }))), /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-days",
			onKeyDown: (event) => {
				const step = STEPS[event.key];
				if (!step) return;
				event.preventDefault();
				event.stopPropagation();
				walked.current = true;
				setAt(addDays(at, step));
			},
			ref: grid
		}, WEEKDAYS.map((name) => /* @__PURE__ */ react$1.createElement("span", {
			"aria-hidden": "true",
			className: "cht-weekday",
			key: name
		}, name)), monthDays(at).map((day) => /* @__PURE__ */ react$1.createElement("button", {
			"aria-current": day === today ? "date" : void 0,
			"aria-label": longDay(day),
			"aria-pressed": day === value,
			"data-day": day,
			"data-outside": day.slice(0, 7) === at.slice(0, 7) ? void 0 : "",
			key: day,
			onClick: () => onChoose(day),
			tabIndex: day === at ? 0 : -1,
			type: "button"
		}, Number(day.slice(8))))));
	}

// src/ui/dialogs.tsx
/** New task, Permissions and the question before deleting a task. */
	const Title = ({ children, icon }) => /* @__PURE__ */ react$1.createElement("span", { className: "cht cht-dialog-title" }, /* @__PURE__ */ react$1.createElement(Icon, {
		name: icon,
		size: 18
	}), children);
	/** All fields stay on one row: long names give way first, then other values,
	* and a field not set keeps its name. */
	const pillFor = (value) => value === void 0 ? "cht-pill cht-unset" : value.length > 12 ? "cht-pill cht-named" : "cht-pill";
	function NewTask({ from, onClose }) {
		const { board, openTask, state, today, ui, viewer } = usePage();
		const { attempt, tell } = useChanges();
		const { person } = useMembers();
		const [task, setTask] = react$1.useState({
			...NEW_TASK,
			...from
		});
		const [quietly, setQuietly] = react$1.useState(false);
		const [saving, setSaving] = react$1.useState(false);
		/** Stays open, with the same choices, for the next task. */
		const [more, setMore] = react$1.useState(false);
		const title = react$1.useRef(null);
		const set = (change) => setTask((now) => ({
			...now,
			...change
		}));
		const lane = laneFor(state.lanes, {
			lane: task.lane,
			status: "open"
		});
		const label = state.labels.find(({ id }) => id === task.labels[0]);
		const module = state.modules.find(({ id }) => id === task.module);
		const [first] = task.assignees;
		const others = task.assignees.some((pubkey) => pubkey !== viewer);
		const add = async () => {
			setSaving(true);
			const added = await attempt(async () => {
				const made = await board.addTask({
					...task,
					lane: lane.id
				});
				if (!quietly) tell(made, made.assignees);
				if (more) ui.toast({ message: `#${made.number} added.` });
				else openTask(made.id);
			});
			setSaving(false);
			if (added && !more) onClose();
			if (!added || !more) return;
			set({
				title: "",
				notes: ""
			});
			title.current?.focus();
		};
		return /* @__PURE__ */ react$1.createElement(ui.Dialog, {
			actions: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement("span", { className: "cht cht-create-more" }, /* @__PURE__ */ react$1.createElement(ui.Switch, {
				checked: more,
				label: "Create more",
				onCheckedChange: setMore
			})), /* @__PURE__ */ react$1.createElement(ui.Button, {
				onClick: onClose,
				variant: "subtle"
			}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
				disabled: !task.title.trim(),
				loading: saving,
				onClick: () => void add(),
				variant: "prominent"
			}, "Add task")),
			dismissOnOutsideClick: false,
			onOpenChange: (open) => open || onClose(),
			open: true,
			title: /* @__PURE__ */ react$1.createElement(Title, { icon: "task" }, "New task")
		}, /* @__PURE__ */ react$1.createElement("div", { className: "cht cht-form" }, /* @__PURE__ */ react$1.createElement("input", {
			"aria-label": "Title",
			autoFocus: true,
			className: "cht-new-title",
			onChange: (event) => set({ title: event.target.value }),
			onKeyDown: (event) => {
				if (event.key === "Enter" && task.title.trim() && !saving) add();
			},
			placeholder: "Title",
			ref: title,
			value: task.title
		}), /* @__PURE__ */ react$1.createElement("textarea", {
			"aria-label": "Notes",
			className: "cht-new-notes",
			onChange: (event) => set({ notes: event.target.value }),
			placeholder: "Notes",
			value: task.notes
		}), /* @__PURE__ */ react$1.createElement("div", { className: "cht-pills" }, /* @__PURE__ */ react$1.createElement(Menu, {
			className: pillFor(lane.name),
			label: `Lane: ${lane.name}`,
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(LaneMark, {
				size: 14,
				type: lane.type
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, lane.name))
		}, /* @__PURE__ */ react$1.createElement(LaneChoices, {
			onChange: (id) => set({ lane: id }),
			value: lane.id
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: first ? "cht-pill cht-named" : "cht-pill cht-unset",
			label: "Assigned to",
			trigger: first ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Face, { person: person(first) }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, task.assignees.length > 1 ? `${task.assignees.length} members` : person(first).name)) : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "user",
				size: 14
			}), "Assign")
		}, /* @__PURE__ */ react$1.createElement(PeopleChoices, {
			onChange: (assignees) => set({ assignees }),
			value: task.assignees
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-pill",
			label: `Type: ${KIND_NAME[task.kind]}`,
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(KindMark, {
				kind: task.kind,
				size: 14
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, KIND_NAME[task.kind]))
		}, /* @__PURE__ */ react$1.createElement(KindChoices, {
			onChoose: (kind) => set({ kind }),
			value: [task.kind]
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-pill",
			label: `Priority: ${PRIORITY_NAME[task.priority]}`,
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(PriorityMark, {
				priority: task.priority,
				size: 14
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, task.priority === "none" ? "Priority" : PRIORITY_NAME[task.priority]))
		}, /* @__PURE__ */ react$1.createElement(PriorityChoices, {
			onChoose: (priority) => set({ priority }),
			value: [task.priority]
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: pillFor(label?.name),
			label: "Labels",
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "tag",
				size: 14
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, task.labels.length > 1 ? `${task.labels.length} labels` : label?.name ?? "Labels"))
		}, /* @__PURE__ */ react$1.createElement(LabelChoices, {
			onChange: (labels) => set({ labels }),
			value: task.labels
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: pillFor(module?.name),
			label: "Module",
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "module",
				size: 14
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, module?.name ?? "Module"))
		}, /* @__PURE__ */ react$1.createElement(ModuleChoices, {
			onChange: ([id]) => set({ module: id }),
			value: task.module ? [task.module] : []
		})), /* @__PURE__ */ react$1.createElement(Menu, {
			className: pillFor(task.due),
			label: "Due date",
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "calendar",
				size: 14
			}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, task.due ? dayLabel(task.due, today) : "Due date"))
		}, /* @__PURE__ */ react$1.createElement(DueChoices, {
			onChange: (due) => set({ due }),
			value: task.due
		}))), others ? /* @__PURE__ */ react$1.createElement(ui.Checkbox, {
			checked: quietly,
			label: QUIETLY,
			onCheckedChange: setQuietly
		}) : null));
	}
	const ACTION_NAME = {
		addTasks: "Add tasks",
		editTasks: "Edit, move, assign and archive tasks",
		deleteTasks: "Delete tasks",
		editLabels: "Create and edit labels and modules",
		deleteLabels: "Delete labels and modules",
		changeLanes: "Add, change and delete lanes"
	};
	function PermissionsDialog({ onClose }) {
		const { board, state, ui } = usePage();
		const { attempt } = useChanges();
		const [chosen, setChosen] = react$1.useState({});
		const [saving, setSaving] = react$1.useState(false);
		const save = async () => {
			setSaving(true);
			const saved = await attempt(() => board.setPermissions(chosen));
			setSaving(false);
			if (saved) onClose();
		};
		return /* @__PURE__ */ react$1.createElement(ui.Dialog, {
			actions: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(ui.Button, {
				onClick: onClose,
				variant: "subtle"
			}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
				loading: saving,
				onClick: () => void save(),
				variant: "prominent"
			}, "Save")),
			description: "Set task permissions for this channel. Guests can only view.",
			dismissOnOutsideClick: false,
			onOpenChange: (open) => open || onClose(),
			open: true,
			title: /* @__PURE__ */ react$1.createElement(Title, { icon: "lock" }, "Permissions")
		}, /* @__PURE__ */ react$1.createElement("div", { className: "cht" }, ACTIONS.map((action) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-permission",
			key: action
		}, /* @__PURE__ */ react$1.createElement("span", null, ACTION_NAME[action]), /* @__PURE__ */ react$1.createElement(ui.Select, {
			label: ACTION_NAME[action],
			onValueChange: (audience) => setChosen({
				...chosen,
				[action]: audience
			}),
			options: [{
				value: "everyone",
				label: "Everyone"
			}, {
				value: "admins",
				label: "Owner and admins"
			}],
			value: chosen[action] ?? state.permissions[action],
			variant: "compact"
		}))), /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "Rules apply to channel tasks only, other connected apps may bypass them.")));
	}
	const AWAY = [{
		value: "archived",
		label: "Archived"
	}, {
		value: "deleted",
		label: "Deleted"
	}];
	/** What is off the board, to bring back. */
	function ArchivedTasks({ onClose }) {
		const { board, ui } = usePage();
		const [tab, setTab] = react$1.useState("archived");
		const both = board.can("deleteTasks");
		return /* @__PURE__ */ react$1.createElement(ui.Dialog, {
			onOpenChange: (open) => open || onClose(),
			open: true,
			title: /* @__PURE__ */ react$1.createElement(Title, { icon: "archive" }, both ? "Archived / Deleted tasks" : "Archived tasks")
		}, /* @__PURE__ */ react$1.createElement("div", { className: "cht cht-away" }, both ? /* @__PURE__ */ react$1.createElement(ui.Tabs, {
			items: AWAY,
			label: "Archived or deleted",
			onValueChange: setTab,
			value: tab,
			variant: "capsule"
		}) : null, /* @__PURE__ */ react$1.createElement("div", { className: "cht-archived" }, both && tab === "deleted" ? /* @__PURE__ */ react$1.createElement(Deleted, null) : /* @__PURE__ */ react$1.createElement(Archived, { onClose }))));
	}
	function Archived({ onClose }) {
		const { board, openTask, state, ui } = usePage();
		const { archive } = useChanges();
		const tasks = state.tasks.filter(({ archived }) => archived).sort((a, b) => b.updatedAt - a.updatedAt);
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, tasks.map((task) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-archived-task",
			key: task.id
		}, /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-found-task",
			onClick: () => {
				onClose();
				openTask(task.id);
			},
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(KindMark, { kind: task.kind }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, "#", task.number, " ", task.title)), board.can("editTasks") && !task.newer ? /* @__PURE__ */ react$1.createElement(ui.Button, {
			onClick: () => void archive(task, false),
			size: "sm",
			variant: "subtle"
		}, "Restore") : null)), tasks.length ? null : /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "Nothing archived."), state.partial ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "This channel has too many tasks to show finished ones here.") : null);
	}
	function Deleted() {
		const { board, today, ui } = usePage();
		const { attempt } = useChanges();
		const { person } = useMembers();
		const [tasks, setTasks] = react$1.useState();
		const [error, setError] = react$1.useState();
		const [restoring, setRestoring] = react$1.useState();
		react$1.useEffect(() => {
			let left = false;
			board.deletedTasks().then((found) => left || setTasks(found), (reason) => left || setError(messageOf(reason)));
			return () => {
				left = true;
			};
		}, [board]);
		const restore = async ({ id, number }) => {
			setRestoring(id);
			const done = await attempt(() => board.restoreTask(id));
			setRestoring(void 0);
			if (!done) return;
			setTasks((all) => all?.filter(({ task }) => task.id !== id));
			ui.toast({ message: `#${number} restored.` });
		};
		if (!tasks) return /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, error ?? "Loading…");
		if (!tasks.length) return /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "Nothing deleted.");
		return tasks.map(({ at, by, task }) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-archived-task",
			key: task.id
		}, /* @__PURE__ */ react$1.createElement("div", { className: "cht-deleted-task" }, /* @__PURE__ */ react$1.createElement(KindMark, { kind: task.kind }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, "#", task.number, " ", task.title), /* @__PURE__ */ react$1.createElement("small", null, person(by).name, " · ", dayLabel(dayOf(/* @__PURE__ */ new Date(at * 1e3)), today))), /* @__PURE__ */ react$1.createElement(ui.Button, {
			disabled: !!restoring,
			loading: restoring === task.id,
			onClick: () => void restore(task),
			size: "sm",
			variant: "subtle"
		}, "Restore")));
	}
	function DeleteTask({ onClose, task }) {
		const { board, closeTask, ui } = usePage();
		const { attempt } = useChanges();
		const [pending, setPending] = react$1.useState(false);
		const remove = async () => {
			setPending(true);
			const done = await attempt(() => board.deleteTask(task.id));
			setPending(false);
			if (!done) return;
			closeTask(task.id);
			onClose();
			ui.toast({
				message: `#${task.number} deleted.`,
				duration: UNDO_MS,
				action: {
					label: "Undo",
					onClick: () => void attempt(() => board.restoreTask(task.id))
				}
			});
		};
		return /* @__PURE__ */ react$1.createElement(ui.AlertDialog, {
			actions: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(ui.Button, {
				disabled: pending,
				onClick: onClose,
				variant: "subtle"
			}, "Cancel"), /* @__PURE__ */ react$1.createElement(ui.Button, {
				loading: pending,
				onClick: () => void remove(),
				variant: "destructive"
			}, "Delete")),
			description: `#${task.number} ${task.title}`,
			onOpenChange: (open) => open || onClose(),
			open: true,
			pending,
			title: "Delete this task?"
		});
	}

// src/ui/Overview.tsx
/** The tasks at a glance: in numbers, by when they are due, by who has them. */
	/** Rows of a card's list. */
	const LISTED = 8;
	const PROGRESS = [
		"done",
		"doing",
		"todo",
		"backlog"
	];
	function Group({ children, icon, title }) {
		return /* @__PURE__ */ react$1.createElement("section", {
			"aria-label": title,
			className: "cht-group"
		}, /* @__PURE__ */ react$1.createElement("h2", null, /* @__PURE__ */ react$1.createElement(Icon, {
			name: icon,
			size: 18
		}), title), children);
	}
	const Nothing = ({ children }) => /* @__PURE__ */ react$1.createElement("p", { className: "cht-none" }, children);
	function Overview({ onRename, onShow, renaming, selected }) {
		const { state, today, viewer } = usePage();
		const { person } = useMembers();
		const { labels, lanes, modules, tasks } = state;
		const { count, dueSoon, finished, loads, open, overdue, progress, waiting } = react$1.useMemo(() => overviewOf(tasks, lanes, today), [
			tasks,
			lanes,
			today
		]);
		const waitsForMe = useWaitsForMe();
		const all = {
			done: count("done"),
			total: open + count("done")
		};
		const rows = (listed) => listed.slice(0, LISTED).map((task) => /* @__PURE__ */ react$1.createElement(Row, {
			key: task.id,
			onRename,
			renaming: task.id === renaming,
			selected: task.id === selected,
			task
		}));
		const people = [...loads.keys()].filter(Boolean).map(person).sort((a, b) => Number(b.pubkey === viewer) - Number(a.pubkey === viewer) || a.name.localeCompare(b.name));
		const part = (id, name, mark, has, filters) => {
			const { done, total } = progress(has);
			return /* @__PURE__ */ react$1.createElement("button", {
				className: "cht-part",
				key: id,
				onClick: () => onShow({ filters }),
				type: "button"
			}, /* @__PURE__ */ react$1.createElement("span", null, mark, /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, name), /* @__PURE__ */ react$1.createElement("small", null, done, "/", total)), /* @__PURE__ */ react$1.createElement("i", null, /* @__PURE__ */ react$1.createElement("b", { style: { width: `${percentOf({
				done,
				total
			})}%` } })));
		};
		/** The viewer's first, then those that someone else can move on. */
		const urgency = (task) => waitsForMe(task) ? 0 : task.waiting?.person ? 1 : 2;
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-overview" }, waiting.length ? /* @__PURE__ */ react$1.createElement(Group, {
			icon: "hourglass",
			title: "Waiting"
		}, /* @__PURE__ */ react$1.createElement("div", { className: "cht-rows cht-all-waiting" }, [...waiting].sort((a, b) => urgency(a) - urgency(b)).map((task) => /* @__PURE__ */ react$1.createElement(Row, {
			key: task.id,
			onRename,
			renaming: task.id === renaming,
			selected: task.id === selected,
			task,
			waiting: true
		})))) : null, /* @__PURE__ */ react$1.createElement("div", { className: "cht-numbers" }, /* @__PURE__ */ react$1.createElement(Tile, {
			mark: /* @__PURE__ */ react$1.createElement(LaneMark, { type: "todo" }),
			name: "Open",
			number: open,
			onPress: () => onShow({})
		}), /* @__PURE__ */ react$1.createElement(Tile, {
			mark: /* @__PURE__ */ react$1.createElement(LaneMark, { type: "doing" }),
			name: "In progress",
			number: count("doing"),
			onPress: () => onShow({ lane: "doing" }),
			tone: "doing"
		}), /* @__PURE__ */ react$1.createElement(Tile, {
			mark: /* @__PURE__ */ react$1.createElement(Icon, { name: "alert" }),
			name: "Overdue",
			number: overdue,
			onPress: () => onShow({ filters: { dues: ["overdue"] } }),
			tone: "overdue"
		}), /* @__PURE__ */ react$1.createElement(Tile, {
			mark: /* @__PURE__ */ react$1.createElement(LaneMark, { type: "done" }),
			name: "Done",
			number: count("done"),
			onPress: () => onShow({ lane: "done" }),
			tone: "done"
		})), /* @__PURE__ */ react$1.createElement(Group, {
			icon: "chart",
			title: "Progress"
		}, /* @__PURE__ */ react$1.createElement("div", {
			"aria-hidden": "true",
			className: "cht-progress"
		}, PROGRESS.filter(count).map((type) => /* @__PURE__ */ react$1.createElement("span", {
			"data-lane-type": type,
			key: type,
			style: { flexGrow: count(type) }
		}))), /* @__PURE__ */ react$1.createElement("div", { className: "cht-legend" }, PROGRESS.map((type) => /* @__PURE__ */ react$1.createElement("span", {
			"data-lane-type": type,
			key: type
		}, LANE_TYPE_NAME[type], " ", count(type))), /* @__PURE__ */ react$1.createElement("strong", null, percentOf(all), "% done"))), /* @__PURE__ */ react$1.createElement("div", { className: "cht-pair" }, /* @__PURE__ */ react$1.createElement(Group, {
			icon: "calendar",
			title: "Due soon"
		}, dueSoon.length ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-rows" }, rows(dueSoon), dueSoon.length > LISTED ? /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-plain",
			onClick: () => onShow({ filters: { dues: ["overdue", "week"] } }),
			type: "button"
		}, dueSoon.length - LISTED, " more") : null) : /* @__PURE__ */ react$1.createElement(Nothing, null, "Nothing due in the next 7 days.")), /* @__PURE__ */ react$1.createElement(Group, {
			icon: "completed",
			title: "Recently completed"
		}, finished.length ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-rows" }, rows(finished)) : /* @__PURE__ */ react$1.createElement(Nothing, null, "Nothing finished yet."))), /* @__PURE__ */ react$1.createElement(Group, {
			icon: "users",
			title: "Assigned tasks"
		}, open ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-loads" }, [...people.map(({ pubkey }) => pubkey), ""].map((pubkey) => {
			const load = loads.get(pubkey);
			return load ? /* @__PURE__ */ react$1.createElement("button", {
				className: "cht-load",
				key: pubkey,
				onClick: () => onShow({ filters: { assignees: [pubkey] } }),
				type: "button"
			}, pubkey ? /* @__PURE__ */ react$1.createElement(Face, { person: person(pubkey) }) : /* @__PURE__ */ react$1.createElement("span", { className: "cht-nobody" }, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "user",
				size: 14
			})), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, pubkey ? person(pubkey).name : "Unassigned"), /* @__PURE__ */ react$1.createElement("small", null, load.overdue ? /* @__PURE__ */ react$1.createElement("em", null, load.overdue, " overdue") : null, load.doing ? /* @__PURE__ */ react$1.createElement("span", null, load.doing, " in progress") : null), /* @__PURE__ */ react$1.createElement("strong", null, load.open, " open")) : null;
		})) : /* @__PURE__ */ react$1.createElement(Nothing, null, "No open tasks.")), /* @__PURE__ */ react$1.createElement("div", { className: "cht-pair" }, /* @__PURE__ */ react$1.createElement(Group, {
			icon: "tag",
			title: "Labels"
		}, labels.length ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-rows" }, labels.map(({ color, id, name }) => part(id, name, /* @__PURE__ */ react$1.createElement(LabelDot, { color }), (task) => task.labels.includes(id), { labels: [id] }))) : /* @__PURE__ */ react$1.createElement(Nothing, null, "No labels yet.")), /* @__PURE__ */ react$1.createElement(Group, {
			icon: "module",
			title: "Modules"
		}, modules.some(({ archived }) => !archived) ? /* @__PURE__ */ react$1.createElement("div", { className: "cht-rows" }, modules.filter(({ archived }) => !archived).map(({ id, name }) => part(id, name, null, (task) => task.module === id, { modules: [id] }))) : /* @__PURE__ */ react$1.createElement(Nothing, null, "No modules yet."))));
	}
	function Tile({ mark, name, number, onPress, tone }) {
		return /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-number",
			onClick: onPress,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement("span", { "data-tone": tone }, mark, name), /* @__PURE__ */ react$1.createElement("strong", null, number));
	}
	/** What fits beside another list: no labels, no module. */
	function Row({ onRename, renaming, selected, task, waiting = false }) {
		const { openTask, state } = usePage();
		const waitsForMe = useWaitsForMe();
		const open = isUnfinished(laneFor(state.lanes, task));
		return /* @__PURE__ */ react$1.createElement("div", {
			...presses(() => openTask(selected ? void 0 : task.id), void 0),
			className: "cht-task-row",
			"data-selected": selected || void 0,
			"data-task": task.id,
			"data-waiting": waiting && waitsForMe(task) || void 0
		}, /* @__PURE__ */ react$1.createElement(KindTile, { kind: task.kind }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-row-id" }, task.number ? `#${task.number}` : null), /* @__PURE__ */ react$1.createElement(Title$1, {
			...renaming ? { onRenamed: () => onRename(void 0) } : {},
			task
		}), waiting ? /* @__PURE__ */ react$1.createElement(WaitsLine, { task }) : null, open && task.priority !== "none" ? /* @__PURE__ */ react$1.createElement(PriorityMark, {
			priority: task.priority,
			size: 14
		}) : null, open ? /* @__PURE__ */ react$1.createElement(DueChip, { task }) : null, /* @__PURE__ */ react$1.createElement(Faces, { pubkeys: task.assignees }));
	}

// src/ui/TaskMenu.tsx
/** What can be done with a task: its panel's menu and a right click. */
	const FIELDS = [
		"Lane",
		"Assigned to",
		"Priority",
		"Type",
		"Labels",
		"Module",
		"Due date"
	];
	function FieldChoices({ field, task }) {
		const { state } = usePage();
		const { edit } = useChanges();
		switch (field) {
			case "Lane": return /* @__PURE__ */ react$1.createElement(LaneChoices, {
				onChange: (lane) => void edit(task, { lane }),
				value: laneFor(state.lanes, task).id
			});
			case "Assigned to": return /* @__PURE__ */ react$1.createElement(AssignChoices, { task });
			case "Priority": return /* @__PURE__ */ react$1.createElement(PriorityChoices, {
				onChoose: (priority) => void edit(task, { priority }),
				value: [task.priority]
			});
			case "Type": return /* @__PURE__ */ react$1.createElement(KindChoices, {
				onChoose: (kind) => void edit(task, { kind }),
				value: [task.kind]
			});
			case "Labels": return /* @__PURE__ */ react$1.createElement(LabelChoices, {
				onChange: (labels) => void edit(task, { labels }),
				value: task.labels
			});
			case "Module": return /* @__PURE__ */ react$1.createElement(ModuleChoices, {
				onChange: ([module]) => void edit(task, { module }),
				value: task.module ? [task.module] : []
			});
			case "Due date": return /* @__PURE__ */ react$1.createElement(DueChoices, {
				onChange: (due) => void edit(task, { due }),
				value: task.due
			});
		}
	}
	/** What the panel has no control for; the rest is beside it. */
	function TaskActions({ onAsk, task }) {
		const { board } = usePage();
		const { archive, copy } = useChanges();
		const mayArchive = board.can("editTasks") && !task.newer;
		const mayDelete = board.can("deleteTasks");
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, task.number ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "copy",
			onSelect: () => void copy(`#${task.number}`, `#${task.number} copied.`)
		}, "Copy ID"), mayArchive || mayDelete ? /* @__PURE__ */ react$1.createElement(MenuLine, null) : null) : null, mayArchive ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: task.archived ? "restore" : "archive",
			onSelect: () => void archive(task, !task.archived)
		}, task.archived ? "Restore" : "Archive") : null, mayDelete ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "trash",
			onSelect: () => onAsk("delete", task),
			tone: "danger"
		}, "Delete task") : null);
	}
	/** A right click's: also what the panel would have, as it may be closed. */
	function TaskMenu({ onAsk, task }) {
		const { board, channel, openTask, state } = usePage();
		const { copy } = useChanges();
		const [field, setField] = react$1.useState();
		if (field) return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "back",
			keepOpen: true,
			onSelect: () => setField(void 0)
		}, field), /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(FieldChoices, {
			field,
			task
		}));
		const mayEdit = board.can("editTasks") && !task.newer;
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "task",
			onSelect: () => openTask(task.id)
		}, "Open"), mayEdit ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "pencil",
			onSelect: () => onAsk("rename", task)
		}, "Rename"), /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "plus",
			onSelect: () => onAsk("link", task)
		}, "Add link"), isUnfinished(laneFor(state.lanes, task)) ? /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "hourglass",
			onSelect: () => onAsk("waiting", task)
		}, "Waiting for") : null, /* @__PURE__ */ react$1.createElement(MenuLine, null), FIELDS.map((name) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			key: name,
			more: true,
			onSelect: () => setField(name)
		}, name))) : null, /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "link",
			onSelect: () => void copy(linkTo({
				channel,
				task: task.id
			}), "Link copied.")
		}, "Copy link"), /* @__PURE__ */ react$1.createElement(TaskActions, {
			onAsk,
			task
		}));
	}

// src/history.ts
/** A task's versions told as what changed from one to the next. */
	const RELATED = {
		blocks: "Blocks",
		blockedBy: "Blocked by",
		relates: "Relates to"
	};
	const capital = (text) => text.charAt(0).toUpperCase() + text.slice(1);
	function added(field, before, after, name, [add, remove]) {
		const listed = (some) => some.map(name).join(", ");
		const has = (some, one) => some.some((other) => JSON.stringify(other) === JSON.stringify(one));
		const more = after.filter((one) => !has(before, one));
		const less = before.filter((one) => !has(after, one));
		return [...more.length ? [{
			field,
			text: `${add} ${listed(more)}`
		}] : [], ...less.length ? [{
			field,
			text: `${remove} ${listed(less)}`
		}] : []];
	}
	const refName = (ref) => ref.title ?? addressOf(ref) ?? ref.key;
	/** What `after` changed, without who; empty when only its place in the lane
	* did. */
	function changesOf(before, after, names) {
		if (!after) return [{ text: "Deleted it" }];
		if (!before) return [{ text: "Added it" }];
		const set = (field, name, was, now) => was === now ? [] : [{
			field,
			text: now ? `Set ${name} to ${now}` : `Cleared ${name}`,
			...was ? { was } : {}
		}];
		const lanes = [names.lane(before), names.lane(after)];
		const waits = ({ person, reason }) => `${person ? `${names.person(person)}: ` : ""}“${reason}”`;
		const waited = [before, after].map(({ waiting }) => waiting && waits(waiting));
		const link = ["Added link", "Removed link"];
		return [
			...before.title === after.title ? [] : [{
				field: "title",
				text: `Renamed it to “${after.title}”`,
				was: before.title
			}],
			...lanes[0] === lanes[1] ? [] : [{
				field: "lane",
				text: `Moved it from ${lanes[0]} to ${lanes[1]}`
			}],
			...added("assignees", before.assignees, after.assignees, names.person, ["Assigned", "Unassigned"]),
			...set("kind", "type", capital(before.kind), capital(after.kind)),
			...set("priority", "priority", capital(before.priority), capital(after.priority)),
			...added("labels", before.labels, after.labels, names.label, ["Added label", "Removed label"]),
			...set("module", "module", before.module && names.module(before.module), after.module && names.module(after.module)),
			...set("due", "due date", before.due, after.due),
			...added("links", before.links, after.links, ({ kind, task }) => `“${RELATED[kind]} ${names.task(task)}”`, link),
			...added("refs", before.refs, after.refs, refName, link),
			...before.notes === after.notes ? [] : [{
				field: "notes",
				text: before.notes ? "Changed notes" : "Added notes",
				was: before.notes,
				now: after.notes
			}],
			...set("doneWhen", "done when", before.doneWhen, after.doneWhen),
			...set("evidence", "evidence", before.evidence, after.evidence),
			...waited[0] === waited[1] ? [] : [{
				field: "waiting",
				text: waited[1] ? `Waiting for ${waited[1]}` : "Cleared waiting for",
				...waited[0] ? { was: waited[0] } : {}
			}],
			...before.archived === after.archived ? [] : [{ text: after.archived ? "Archived it" : "Restored it" }]
		];
	}

// src/ui/Chat.tsx
/** A task's chat: one thread of the channel, in Buzz's own view of it. */
	/** Whether the thread's first message is still there; undefined until known.
	* Nothing can be said in a thread that lost it. */
	function useStarted(thread) {
		const { board } = usePage();
		const [found, setFound] = react$1.useState();
		react$1.useEffect(() => {
			if (!thread) return;
			let left = false;
			const say = (is) => {
				if (!left) setFound({
					thread,
					is
				});
			};
			board.hasMessage(thread).then(say, () => say(true));
			return () => {
				left = true;
			};
		}, [board, thread]);
		if (!thread) return false;
		return found?.thread === thread ? found.is : void 0;
	}
	function Chat({ task }) {
		const { board, channel, conversation, session, ui } = usePage();
		const { person } = useMembers();
		const { startChat } = useChanges();
		const [starting, setStarting] = react$1.useState(false);
		const { thread } = task;
		const started = useStarted(thread);
		const { Workspace } = conversation.ui;
		if (started === void 0 || starting) return /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint cht-details" }, starting ? "Starting…" : "Loading…");
		if (thread && started && Workspace) return /* @__PURE__ */ react$1.createElement("div", { className: "cht-chat" }, /* @__PURE__ */ react$1.createElement(Workspace, {
			composerDefault: task.assignees.find((who) => person(who).agent),
			embedded: true,
			id: `task:${task.id}`,
			key: thread,
			label: `Chat about #${task.number}`,
			scope: session.scope,
			session,
			target: {
				channelId: channel,
				threadId: thread
			}
		}));
		const mayStart = board.can("editTasks") && !task.newer && !!session.messages;
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-no-chat" }, /* @__PURE__ */ react$1.createElement(ui.EmptyState, {
			action: mayStart ? /* @__PURE__ */ react$1.createElement(ui.Button, {
				onClick: () => {
					setStarting(true);
					startChat(task).finally(() => setStarting(false));
				},
				size: "sm",
				variant: "prominent"
			}, "Start chat") : void 0,
			description: mayStart ? "Starting a chat will post this task to the channel, without notifying anyone." : "Whoever may edit tasks can start one.",
			frame: "none",
			icon: /* @__PURE__ */ react$1.createElement(Icon, {
				name: "chat",
				size: 24
			}),
			title: thread ? "This chat was deleted" : "No messages yet"
		}));
	}

// src/ui/TaskPanel.tsx
/** One task: its fields, notes and history. */
	const FIELD_ICON = {
		Lane: /* @__PURE__ */ react$1.createElement(Icon, { name: "lane" }),
		"Assigned to": /* @__PURE__ */ react$1.createElement(Icon, { name: "user" }),
		Type: /* @__PURE__ */ react$1.createElement(Icon, { name: "type" }),
		Priority: /* @__PURE__ */ react$1.createElement(PriorityBars, { priority: "high" }),
		Labels: /* @__PURE__ */ react$1.createElement(Icon, { name: "tag" }),
		"Due date": /* @__PURE__ */ react$1.createElement(Icon, { name: "calendar" }),
		Module: /* @__PURE__ */ react$1.createElement(Icon, { name: "module" })
	};
	const None = () => /* @__PURE__ */ react$1.createElement("span", { className: "cht-none" }, "None");
	function Field({ children, many = false, name, task }) {
		const may = useMayEdit(task);
		const choices = /* @__PURE__ */ react$1.createElement(FieldChoices, {
			field: name,
			task
		});
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-field" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-field-name" }, FIELD_ICON[name], name), /* @__PURE__ */ react$1.createElement("span", { className: "cht-value" }, many || !may ? children ?? (may ? null : /* @__PURE__ */ react$1.createElement(None, null)) : null, may ? /* @__PURE__ */ react$1.createElement(Menu, {
			align: "end",
			className: many ? "cht-plus" : "cht-control",
			label: name,
			trigger: many ? /* @__PURE__ */ react$1.createElement(Icon, {
				name: "plus",
				size: 12
			}) : children ?? "None"
		}, choices) : null));
	}
	function useMayEdit(task) {
		const { board } = usePage();
		return board.can("editTasks") && !task.newer;
	}
	function Section({ action, children, name }) {
		return /* @__PURE__ */ react$1.createElement("section", {
			"aria-label": name,
			className: "cht-section"
		}, /* @__PURE__ */ react$1.createElement("header", null, /* @__PURE__ */ react$1.createElement("h3", null, name), action), children);
	}
	const TYPING_PAUSE_MS = 2e3;
	/** Text saved when typing pauses and when the person leaves it; what others
	* save meanwhile shows unless it is being typed in. */
	function Text({ label, lines, name, placeholder, task }) {
		const { edit } = useChanges();
		const [typed, setTyped] = react$1.useState();
		const over = react$1.useRef(task);
		const latest = react$1.useRef({
			edit,
			typed
		});
		latest.current = {
			edit,
			typed
		};
		const area = react$1.useRef(null);
		const value = typed ?? task[name];
		react$1.useLayoutEffect(() => {
			const element = area.current;
			if (!element) return;
			element.style.height = "auto";
			element.style.height = `${element.scrollHeight}px`;
		}, [value]);
		const save = react$1.useCallback(async () => {
			const { edit, typed } = latest.current;
			const text = lines === "one" ? typed?.trim() : typed;
			const before = over.current;
			if (text === void 0 || text === before[name]) return;
			if (name === "title" && !text) return;
			over.current = {
				...before,
				[name]: text
			};
			if (!await edit(before, { [name]: text }) && over.current[name] === text) over.current = before;
		}, [lines, name]);
		react$1.useEffect(() => {
			if (typed === void 0) return;
			const timer = setTimeout(() => void save(), TYPING_PAUSE_MS);
			return () => clearTimeout(timer);
		}, [typed, save]);
		react$1.useEffect(() => () => void save(), [save]);
		return /* @__PURE__ */ react$1.createElement("textarea", {
			"aria-label": label,
			className: `cht-text cht-text-${name}`,
			onBlur: () => {
				save();
				setTyped(void 0);
			},
			onChange: (event) => setTyped(event.target.value),
			onFocus: () => {
				over.current = task;
			},
			onKeyDown: (event) => {
				if (event.nativeEvent.isComposing) return;
				const field = event.currentTarget;
				const leave = () => field.closest("aside")?.focus();
				if (event.key === "Enter" && (lines === "one" || event.ctrlKey)) {
					event.preventDefault();
					leave();
				}
				onEscape(leave)(event);
			},
			placeholder,
			ref: area,
			rows: 1,
			value
		});
	}
	/** Shown as the app shows a message; a press on it edits the text. */
	function Notes({ task }) {
		const { conversation, session } = usePage();
		const { Markdown } = conversation.ui;
		const [editing, setEditing] = react$1.useState(false);
		if (!useMayEdit(task)) return task.notes ? /* @__PURE__ */ react$1.createElement(Section, { name: "Notes" }, /* @__PURE__ */ react$1.createElement("div", { className: "cht-notes" }, /* @__PURE__ */ react$1.createElement(Markdown, {
			content: task.notes,
			scale: "message",
			session
		}))) : null;
		return /* @__PURE__ */ react$1.createElement(Section, { name: "Notes" }, editing || !task.notes ? /* @__PURE__ */ react$1.createElement("div", {
			onBlur: () => setEditing(false),
			ref: (box) => {
				if (editing) box?.querySelector("textarea")?.focus();
			}
		}, /* @__PURE__ */ react$1.createElement(Text, {
			label: "Notes",
			lines: "many",
			name: "notes",
			placeholder: "Add notes…",
			task
		})) : /* @__PURE__ */ react$1.createElement("div", {
			"aria-label": "Edit notes",
			className: "cht-notes",
			onClick: (event) => {
				if (!event.target.closest("a, button")) setEditing(true);
			},
			onKeyDown: (event) => {
				if (event.target !== event.currentTarget || event.key !== "Enter") return;
				event.preventDefault();
				setEditing(true);
			},
			role: "button",
			tabIndex: 0
		}, /* @__PURE__ */ react$1.createElement(Markdown, {
			content: task.notes,
			scale: "message",
			session
		})));
	}
	/** One line of text under its own heading. */
	function Line({ hint, label, name, task }) {
		const may = useMayEdit(task);
		if (!may && !task[name]) return null;
		return /* @__PURE__ */ react$1.createElement(Section, { name: label }, may ? /* @__PURE__ */ react$1.createElement(Text, {
			label,
			lines: "one",
			name,
			placeholder: hint,
			task
		}) : /* @__PURE__ */ react$1.createElement("p", { className: "cht-text" }, task[name]));
	}
	function PersonChoice({ onChoose, person }) {
		const close = useCloseMenu();
		return /* @__PURE__ */ react$1.createElement(PeopleChoices, {
			myself: "Me",
			onChange: (chosen) => {
				onChoose(chosen.find((one) => one !== person));
				close();
			},
			value: person ? [person] : []
		});
	}
	/** Whom, or what, the task waits for. */
	function WaitForm({ onClose, task }) {
		const { ui, viewer } = usePage();
		const { person } = useMembers();
		const { wait } = useChanges();
		const [who, setWho] = react$1.useState(task.waiting?.person);
		const [reason, setReason] = react$1.useState(task.waiting?.reason ?? "");
		const [saving, setSaving] = react$1.useState(false);
		const form = react$1.useRef(null);
		react$1.useEffect(() => {
			form.current?.querySelector("input")?.focus();
		}, []);
		const save = async () => {
			setSaving(true);
			const saved = await wait(task, {
				person: who,
				reason: reason.trim(),
				by: viewer
			});
			setSaving(false);
			if (saved) onClose();
		};
		return /* @__PURE__ */ react$1.createElement("form", {
			className: "cht-panel-form",
			onKeyDown: onEscape(onClose),
			onSubmit: (event) => {
				event.preventDefault();
				if (reason.trim() && !saving) save();
			},
			ref: form
		}, /* @__PURE__ */ react$1.createElement("span", { className: "cht-link-types" }, /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-pill",
			label: "Who it waits for",
			trigger: who ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Face, { person: person(who) }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, who === viewer ? "Me" : person(who).name)) : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "user",
				size: 14
			}), "Choose a person (optional)")
		}, /* @__PURE__ */ react$1.createElement(PersonChoice, {
			onChoose: setWho,
			person: who
		}))), /* @__PURE__ */ react$1.createElement("div", { className: "cht-link-field" }, /* @__PURE__ */ react$1.createElement(ui.Input, {
			"aria-label": "What is needed",
			maxLength: 200,
			onValueChange: setReason,
			placeholder: "What is this task waiting for?",
			value: reason
		}), /* @__PURE__ */ react$1.createElement(ui.Button, {
			disabled: !reason.trim(),
			loading: saving,
			size: "sm",
			type: "submit"
		}, task.waiting ? "Save" : "Set")), /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, !who ? "Pick the channel member it's waiting on. Leave empty if it's waiting on something outside the channel." : who === viewer ? "The task shows in red for you." : `${person(who).name} is asked in the task's chat.`));
	}
	/** Before the task's fields, as it comes before the work. */
	function WaitingNote({ task }) {
		const { state, ui, viewer } = usePage();
		const { person } = useMembers();
		const { reply } = useChanges();
		const [text, setText] = react$1.useState("");
		const [sending, setSending] = react$1.useState(false);
		const mine = useWaitsForMe()(task);
		const asker = task.waiting?.by ?? "";
		const answers = mine && asker !== viewer && state.roster.has(asker) && !task.newer && !state.archived;
		const send = async () => {
			setSending(true);
			if (await reply(task, text.trim())) setText("");
			setSending(false);
		};
		return /* @__PURE__ */ react$1.createElement(Waits, { task }, (title, reason) => /* @__PURE__ */ react$1.createElement("section", {
			"aria-label": "Waiting",
			className: "cht-waiting-note",
			"data-waiting": mine || void 0
		}, /* @__PURE__ */ react$1.createElement("h3", null, title), /* @__PURE__ */ react$1.createElement("p", null, reason), answers ? /* @__PURE__ */ react$1.createElement("form", {
			className: "cht-link-field",
			onSubmit: (event) => {
				event.preventDefault();
				if (text.trim() && !sending) send();
			}
		}, /* @__PURE__ */ react$1.createElement(ui.Input, {
			"aria-label": "Reply",
			onValueChange: setText,
			placeholder: `Reply to ${person(asker).name}`,
			value: text
		}), /* @__PURE__ */ react$1.createElement(ui.Button, {
			disabled: !text.trim(),
			loading: sending,
			size: "sm",
			type: "submit",
			variant: "prominent"
		}, "Reply")) : null));
	}
	/** What the task waits for among its fields: set, changed and cleared here. */
	function WaitingField({ onEdit, task }) {
		const { viewer } = usePage();
		const { person } = useMembers();
		const { wait } = useChanges();
		const { waiting } = task;
		const who = waiting?.person;
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-field" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-field-name" }, /* @__PURE__ */ react$1.createElement(Icon, { name: "hourglass" }), "Waiting for"), /* @__PURE__ */ react$1.createElement("span", { className: "cht-value cht-one-line" }, /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Waiting for",
			className: "cht-control",
			onClick: onEdit,
			type: "button"
		}, who ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Face, { person: person(who) }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, who === viewer ? "Me" : person(who).name)) : /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, waiting?.reason ?? "None")), waiting ? /* @__PURE__ */ react$1.createElement(Hint, { text: "Clear" }, /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Clear waiting for",
			className: "cht-small-tool",
			onClick: () => void wait(task, void 0),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "x",
			size: 14
		}))) : null));
	}
	const LINK_TYPES = ["address", ...RELATIONS];
	const RESULTS = 8;
	/** To an address, or to another task of the channel. */
	function AddLink({ onClose, task }) {
		const { state, ui } = usePage();
		const { edit } = useChanges();
		const names = useNames();
		const [type, setType] = react$1.useState("address");
		const [text, setText] = react$1.useState("");
		const [saving, setSaving] = react$1.useState(false);
		const form = react$1.useRef(null);
		react$1.useEffect(() => {
			form.current?.querySelector("input")?.focus();
		}, [type]);
		const linked = relationsOf(task, state.tasks);
		const found = type === "address" ? [] : state.tasks.filter((other) => other.id !== task.id && !other.archived && !linked.some((link) => link.kind === type && link.task === other.id) && isFound(other, text)).slice(0, RESULTS);
		const ref = type === "address" ? refOf(text) : void 0;
		const save = async (changes) => {
			setSaving(true);
			const saved = await edit(task, changes);
			setSaving(false);
			if (saved) onClose();
		};
		const toTask = (other) => {
			if (type !== "address") save({ links: [...task.links, {
				kind: type,
				task: other
			}] });
		};
		return /* @__PURE__ */ react$1.createElement("form", {
			className: "cht-panel-form cht-add-link",
			onKeyDown: onEscape(onClose),
			onSubmit: (event) => {
				event.preventDefault();
				const [first] = found;
				if (saving) return;
				if (first && text.trim()) toTask(first.id);
				if (!ref) return;
				if (task.refs.some(({ key }) => key === ref.key)) onClose();
				else save({ refs: [...task.refs, ref] });
			},
			ref: form
		}, /* @__PURE__ */ react$1.createElement("span", { className: "cht-link-types" }, LINK_TYPES.map((each) => /* @__PURE__ */ react$1.createElement("button", {
			"aria-pressed": each === type,
			className: "cht-pill",
			key: each,
			onClick: () => setType(each),
			type: "button"
		}, each === "address" ? "Link" : RELATED[each]))), /* @__PURE__ */ react$1.createElement("div", { className: "cht-link-field" }, /* @__PURE__ */ react$1.createElement(ui.Input, {
			"aria-label": type === "address" ? "Address" : "Search tasks",
			onValueChange: setText,
			placeholder: type === "address" ? "https://… or buzz://…" : "Search tasks",
			value: text
		}), type === "address" ? /* @__PURE__ */ react$1.createElement(ui.Button, {
			disabled: !ref,
			loading: saving,
			size: "sm",
			type: "submit"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "plus",
			size: 14
		}), "Add") : null), type === "address" ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "A web address, or a Buzz link to a message, commit, review or file.") : /* @__PURE__ */ react$1.createElement("div", null, found.map((other) => /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-found-task",
			disabled: saving,
			key: other.id,
			onClick: () => toTask(other.id),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(KindMark, { kind: other.kind }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, names.task(other.id)))), found.length ? null : /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "No task matches.")));
	}
	function Links({ adding, onAdding, task }) {
		const { conversation, openTask, session, state } = usePage();
		const { Markdown } = conversation.ui;
		const { edit } = useChanges();
		const names = useNames();
		const may = useMayEdit(task);
		const relations = relationsOf(task, state.tasks);
		if (!may && !relations.length && !task.refs.length) return null;
		const row = (key, kind, text, content, remove) => /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-link-row",
			key
		}, /* @__PURE__ */ react$1.createElement("div", null, /* @__PURE__ */ react$1.createElement("span", { className: "cht-link-kind" }, kind), content), may ? /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": `Remove link: ${kind} ${text}`,
			className: "cht-small-tool",
			onClick: remove,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "x",
			size: 14
		})) : null);
		return /* @__PURE__ */ react$1.createElement(Section, {
			action: may ? /* @__PURE__ */ react$1.createElement("button", {
				"aria-expanded": adding,
				"aria-label": adding ? "Cancel link" : "Add link",
				className: "cht-small-tool",
				onClick: () => onAdding(!adding),
				type: "button"
			}, /* @__PURE__ */ react$1.createElement(Icon, {
				name: adding ? "x" : "plus",
				size: 14
			})) : null,
			name: "Links"
		}, may && adding ? /* @__PURE__ */ react$1.createElement(AddLink, {
			onClose: () => onAdding(false),
			task
		}) : null, relations.map((relation) => {
			const { kind, task: id } = relation;
			const name = names.task(id);
			return row(`${kind} ${id}`, RELATED[kind], name, state.tasks.some((other) => other.id === id) ? /* @__PURE__ */ react$1.createElement("button", {
				className: "cht-link-task",
				onClick: () => openTask(id),
				type: "button"
			}, name) : /* @__PURE__ */ react$1.createElement("span", { className: "cht-none" }, state.partial ? "A task not shown" : "A deleted task"), () => {
				for (const { links, task: from } of unlinked(task, relation, state.tasks)) edit(from, { links });
			});
		}), task.refs.map((ref) => {
			const address = addressOf(ref);
			return row(ref.key, "Link", refName(ref), address ? /* @__PURE__ */ react$1.createElement(Markdown, {
				content: `<${address}>`,
				scale: "message",
				session
			}) : /* @__PURE__ */ react$1.createElement("span", null, refName(ref)), () => void edit(task, { refs: task.refs.filter(({ key }) => key !== ref.key) }));
		}));
	}
	const timestamp = (at) => (/* @__PURE__ */ new Date(at * 1e3)).toLocaleString(void 0, {
		dateStyle: "medium",
		timeStyle: "short"
	});
	function Details({ filling, onFill, task }) {
		const { session, state, today, ui } = usePage();
		const { archive } = useChanges();
		const { person } = useMembers();
		const creator = usePeople(session, task.createdBy ? [task.createdBy] : []);
		const may = useMayEdit(task);
		const lane = laneFor(state.lanes, task);
		const labels = state.labels.filter(({ id }) => task.labels.includes(id));
		const module = state.modules.find(({ id }) => id === task.module);
		const waitForm = may && filling === "waiting" ? /* @__PURE__ */ react$1.createElement(Section, {
			action: /* @__PURE__ */ react$1.createElement("button", {
				"aria-label": "Cancel waiting for",
				className: "cht-small-tool",
				onClick: () => onFill(void 0),
				type: "button"
			}, /* @__PURE__ */ react$1.createElement(Icon, {
				name: "x",
				size: 14
			})),
			name: "Waiting for"
		}, /* @__PURE__ */ react$1.createElement(WaitForm, {
			onClose: () => onFill(void 0),
			task
		})) : null;
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-details" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, task.number ? `#${task.number}` : "No number"), may ? /* @__PURE__ */ react$1.createElement(Text, {
			key: task.id,
			label: "Title",
			lines: "one",
			name: "title",
			placeholder: "Title",
			task
		}) : /* @__PURE__ */ react$1.createElement("h2", { className: "cht-text-title" }, task.title), task.archived ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-archived-note" }, /* @__PURE__ */ react$1.createElement(Icon, { name: "archive" }), "Archived", /* @__PURE__ */ react$1.createElement("span", { className: "cht-space" }), may ? /* @__PURE__ */ react$1.createElement(ui.Button, {
			onClick: () => void archive(task, false),
			size: "sm",
			variant: "subtle"
		}, "Restore") : null) : null, task.newer ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint" }, "A newer version of Channel Tasks saved this task. Update to change it.") : null, /* @__PURE__ */ react$1.createElement(WaitingNote, {
			key: `${task.id} waiting`,
			task
		}), /* @__PURE__ */ react$1.createElement(Field, {
			name: "Lane",
			task
		}, /* @__PURE__ */ react$1.createElement(LaneMark, { type: lane.type }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, task.status === "canceled" && lane.type !== "canceled" ? `${lane.name} (canceled)` : lane.name)), /* @__PURE__ */ react$1.createElement(Field, {
			many: true,
			name: "Assigned to",
			task
		}, task.assignees.length ? task.assignees.map((pubkey) => /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			key: pubkey
		}, /* @__PURE__ */ react$1.createElement(Face, { person: person(pubkey) }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, person(pubkey).name))) : null), /* @__PURE__ */ react$1.createElement(Field, {
			name: "Type",
			task
		}, /* @__PURE__ */ react$1.createElement(KindMark, { kind: task.kind }), KIND_NAME[task.kind]), /* @__PURE__ */ react$1.createElement(Field, {
			name: "Priority",
			task
		}, /* @__PURE__ */ react$1.createElement(PriorityMark, { priority: task.priority }), PRIORITY_NAME[task.priority]), /* @__PURE__ */ react$1.createElement(Field, {
			many: true,
			name: "Labels",
			task
		}, labels.length ? labels.map((label) => /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			key: label.id
		}, /* @__PURE__ */ react$1.createElement(LabelDot, { color: label.color }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, label.name))) : null), /* @__PURE__ */ react$1.createElement(Field, {
			name: "Due date",
			task
		}, task.due ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, { name: "calendar" }), dayLabel(task.due, today)) : null), /* @__PURE__ */ react$1.createElement(Field, {
			name: "Module",
			task
		}, module ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, module.name) : null), may && isUnfinished(lane) ? waitForm ?? /* @__PURE__ */ react$1.createElement(WaitingField, {
			onEdit: () => onFill("waiting"),
			task
		}) : null, /* @__PURE__ */ react$1.createElement(Links, {
			adding: filling === "link",
			onAdding: (on) => onFill(on ? "link" : void 0),
			task
		}), /* @__PURE__ */ react$1.createElement(Line, {
			hint: "What finished looks like…",
			label: "Done when",
			name: "doneWhen",
			task
		}), lane.type === "done" || lane.type === "canceled" || task.evidence ? /* @__PURE__ */ react$1.createElement(Line, {
			hint: "Why it is finished…",
			label: "Evidence",
			name: "evidence",
			task
		}) : null, /* @__PURE__ */ react$1.createElement(Notes, {
			key: `${task.id} notes`,
			task
		}), /* @__PURE__ */ react$1.createElement("p", { className: "cht-created" }, "Created ", timestamp(task.createdAt), task.createdBy ? ` by ${creator(task.createdBy).name}` : null));
	}
	function History({ task }) {
		const { board, session } = usePage();
		const { edit, tell } = useChanges();
		const names = useNames();
		const may = useMayEdit(task);
		const [read, setRead] = react$1.useState();
		const [error, setError] = react$1.useState();
		const { id } = task;
		const version = task.head.id;
		react$1.useEffect(() => {
			let current = true;
			board.history(id).then((versions) => current && setRead(versions), (reason) => current && setError(messageOf(reason)));
			return () => {
				current = false;
			};
		}, [
			board,
			id,
			version
		]);
		const person = usePeople(session, [...new Set(read?.map(({ by }) => by))]);
		if (!read) return /* @__PURE__ */ react$1.createElement("p", { className: "cht-hint cht-details" }, error ?? "Loading…");
		const entries = read.map((entry, at) => ({
			...entry,
			changes: changesOf(read[at - 1]?.task, entry.task, names)
		})).filter(({ changes }) => changes.length).reverse();
		const putBack = async (then, field) => {
			if (await edit(task, { [field]: then[field] }) && field === "assignees") tell(task, then.assignees.filter((one) => !task.assignees.includes(one)));
		};
		/** Fields changed again since the entry being drawn. */
		const since = /* @__PURE__ */ new Set();
		return /* @__PURE__ */ react$1.createElement("ol", { className: "cht-history" }, entries.map(({ at, by, changes, task: then }, index) => {
			const past = new Set(since);
			for (const { field } of changes) if (field) since.add(field);
			return /* @__PURE__ */ react$1.createElement("li", { key: entries.length - index }, /* @__PURE__ */ react$1.createElement(Face, { person: person(by) }), /* @__PURE__ */ react$1.createElement("div", null, /* @__PURE__ */ react$1.createElement("b", null, person(by).name), " ", /* @__PURE__ */ react$1.createElement("time", { dateTime: (/* @__PURE__ */ new Date(at * 1e3)).toISOString() }, timestamp(at)), changes.map(({ field, now, text, was }) => {
				const first = !!field && past.delete(field);
				return /* @__PURE__ */ react$1.createElement("div", {
					className: "cht-change",
					key: text
				}, /* @__PURE__ */ react$1.createElement("p", null, text), first && then && may ? /* @__PURE__ */ react$1.createElement("button", {
					"aria-label": `Restore this value: ${text}`,
					className: "cht-small-tool",
					onClick: () => void putBack(then, field),
					type: "button"
				}, /* @__PURE__ */ react$1.createElement(Icon, {
					name: "restore",
					size: 14
				})) : null, was ? /* @__PURE__ */ react$1.createElement("del", null, was) : null, now ? /* @__PURE__ */ react$1.createElement("ins", null, now) : null);
			})));
		}));
	}
	const TABS = [
		{
			icon: "details",
			name: "Details"
		},
		{
			icon: "chat",
			name: "Chat"
		},
		{
			icon: "history",
			name: "History"
		}
	];
	function TaskPanel({ filling, handle, onAsk, onFill, task }) {
		const { openTask } = usePage();
		const [tab, setTab] = react$1.useState("Details");
		const close = () => openTask(void 0);
		react$1.useEffect(() => {
			if (filling) setTab("Details");
		}, [filling]);
		return /* @__PURE__ */ react$1.createElement("aside", {
			"aria-label": `Task #${task.number}`,
			className: "cht-panel",
			tabIndex: -1,
			"data-beside": handle ? "" : void 0
		}, handle, /* @__PURE__ */ react$1.createElement("div", { className: "cht-panel-head" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-tabs" }, handle ? null : /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-back",
			onClick: close,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "arrow" }), "Tasks"), TABS.map(({ icon, name }) => /* @__PURE__ */ react$1.createElement("button", {
			"aria-pressed": tab === name,
			key: name,
			onClick: () => setTab(name),
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: icon }), name))), /* @__PURE__ */ react$1.createElement("span", { className: "cht-space" }), /* @__PURE__ */ react$1.createElement(Menu, {
			align: "end",
			className: "cht-tool",
			label: "Task actions",
			trigger: /* @__PURE__ */ react$1.createElement(Icon, { name: "dots" })
		}, /* @__PURE__ */ react$1.createElement(TaskActions, {
			onAsk,
			task
		})), handle ? /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "Close task",
			className: "cht-tool",
			onClick: close,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "x" })) : null), /* @__PURE__ */ react$1.createElement("div", { className: "cht-panel-body" }, tab === "Details" ? /* @__PURE__ */ react$1.createElement(Details, {
			filling,
			onFill,
			task
		}) : tab === "Chat" ? /* @__PURE__ */ react$1.createElement(Chat, { task }) : /* @__PURE__ */ react$1.createElement(History, { task })));
	}

// src/ui/Toolbar.tsx
/** Above the tasks: which view, swimlanes, filters, search, display options,
	* permissions, New. */
	const HIDEABLE = ["backlog", "canceled"];
	const FIELD_NAME = {
		number: "ID",
		priority: "Priority",
		assignees: "Assigned to",
		due: "Due date",
		labels: "Labels",
		module: "Module"
	};
	const SWIMLANES_NAME = {
		none: "None",
		module: "Module",
		priority: "Priority",
		label: "Label"
	};
	const SWIMLANES_ICON = {
		none: /* @__PURE__ */ react$1.createElement(Icon, { name: "none" }),
		module: /* @__PURE__ */ react$1.createElement(Icon, { name: "module" }),
		priority: /* @__PURE__ */ react$1.createElement(PriorityBars, { priority: "high" }),
		label: /* @__PURE__ */ react$1.createElement(Icon, { name: "tag" })
	};
	const DENSITY_NAME = {
		comfortable: "Comfortable",
		compact: "Compact"
	};
	/** One display option's choices, in place of the menu that led to them. */
	function OptionChoices({ option }) {
		const [display, setDisplay] = useDisplay();
		const choices = (key, names) => Object.keys(names).map((value) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: display[key] === value,
			key: value,
			onSelect: () => setDisplay({ [key]: value })
		}, names[value]));
		switch (option) {
			case "Show on cards": return CARD_FIELDS.map((field) => /* @__PURE__ */ react$1.createElement(MenuItem, {
				checked: !display.hiddenFields.includes(field),
				keepOpen: true,
				key: field,
				onSelect: () => setDisplay({ hiddenFields: toggled(display.hiddenFields, field) })
			}, FIELD_NAME[field]));
			case "Density": return choices("density", DENSITY_NAME);
			case "Done lanes show": return choices("doneWindow", DONE_NAME);
		}
	}
	const OPTIONS = [
		"Show on cards",
		"Density",
		"Done lanes show"
	];
	function DisplayOptions({ onArchived }) {
		const { board } = usePage();
		const [display, setDisplay] = useDisplay();
		const [option, setOption] = react$1.useState();
		if (option) return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "back",
			keepOpen: true,
			onSelect: () => setOption(void 0)
		}, option), /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(OptionChoices, { option }));
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(MenuTitle, null, "Show lanes"), HIDEABLE.map((type) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			checked: !display.hiddenLanes.includes(type),
			keepOpen: true,
			key: type,
			onSelect: () => setDisplay({ hiddenLanes: toggled(display.hiddenLanes, type) })
		}, /* @__PURE__ */ react$1.createElement(LaneMark, { type }), LANE_TYPE_NAME[type])), /* @__PURE__ */ react$1.createElement(MenuLine, null), OPTIONS.map((name) => /* @__PURE__ */ react$1.createElement(MenuItem, {
			key: name,
			more: true,
			onSelect: () => setOption(name)
		}, name)), /* @__PURE__ */ react$1.createElement(MenuLine, null), /* @__PURE__ */ react$1.createElement(MenuItem, {
			icon: "archive",
			onSelect: onArchived
		}, board.can("deleteTasks") ? "Archived / Deleted" : "Archived"));
	}
	function Toolbar({ onArchived, onNew, onPermissions, wide }) {
		const { board, channel } = usePage();
		const [{ filters, search }, setView] = useView(channel);
		const [display, setDisplay] = useDisplay();
		const { overview } = display;
		const shown = overview ? "overview" : wide ? display.layout : "list";
		/** They slide on a press of their button, not when the page shows again. */
		const [pressed, setPressed] = react$1.useState(false);
		const tool = (name, label, pressed, onClick) => /* @__PURE__ */ react$1.createElement(Hint, {
			below: true,
			text: label
		}, /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": label,
			"aria-pressed": pressed,
			className: "cht-tool",
			onClick,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name })));
		/** One of several, of which one is always on. */
		const choice = (icon, label, on, change) => /* @__PURE__ */ react$1.createElement(Hint, {
			below: true,
			key: label,
			text: label
		}, /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": label,
			"aria-pressed": on,
			onClick: () => setDisplay(change),
			type: "button"
		}, icon));
		const view = (name, label, change) => choice(/* @__PURE__ */ react$1.createElement(Icon, { name }), label, shown === name, change);
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-head" }, /* @__PURE__ */ react$1.createElement("span", { className: "cht-layouts" }, view("overview", "Overview", { overview: true }), wide ? view("kanban", "Kanban", {
			layout: "kanban",
			overview: false
		}) : null, view("list", "List", {
			...wide ? { layout: "list" } : {},
			overview: false
		})), shown === "kanban" ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-layouts" }, SWIMLANES.map((by) => choice(SWIMLANES_ICON[by], `Swimlanes - ${SWIMLANES_NAME[by]}`, display.swimlanes === by, { swimlanes: by }))) : null, overview ? null : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Hint, {
			below: true,
			text: display.filters ? "Hide filters" : "Show filters"
		}, /* @__PURE__ */ react$1.createElement("button", {
			"aria-expanded": display.filters,
			"aria-label": "Filters",
			"aria-pressed": display.filters,
			className: "cht-tool cht-filters-button",
			"data-on": !display.filters && isFiltered(filters) || void 0,
			onClick: () => {
				setPressed(true);
				setDisplay({ filters: !display.filters });
			},
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, { name: "filter" }))), /* @__PURE__ */ react$1.createElement(Filters, {
			open: display.filters,
			slides: pressed
		})), /* @__PURE__ */ react$1.createElement("span", { className: "cht-tools" }, overview ? null : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, tool("search", "Search tasks", search !== void 0, () => setView({ search: search === void 0 ? "" : void 0 })), /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-tool",
			hint: true,
			label: "Display options",
			trigger: /* @__PURE__ */ react$1.createElement(Icon, { name: "display" })
		}, /* @__PURE__ */ react$1.createElement(DisplayOptions, { onArchived }))), board.can("changePermissions") ? tool("lock", "Permissions", void 0, onPermissions) : null, board.can("addTasks") ? /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": "New task",
			className: "cht-new",
			onClick: onNew,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "plus",
			size: 14
		}), /* @__PURE__ */ react$1.createElement("span", null, wide ? "New task" : "New")) : null));
	}
	/** Narrower, the filters show icons in place of their names. */
	const NAMES_WIDTH = 368;
	function Filter({ bare, children, chosen, icon, name, onClear }) {
		const on = chosen.length > 0;
		return /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-filter",
			"data-on": on || void 0
		}, /* @__PURE__ */ react$1.createElement(Menu, {
			className: "cht-pill",
			hint: bare,
			label: on ? `${name}: ${chosen.map(({ text }) => text).join(", ")}` : name,
			trigger: /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, on ? chosen.map(({ icon, key, text }) => /* @__PURE__ */ react$1.createElement(react$1.Fragment, { key }, icon, /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, text))) : null, on ? null : /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement("span", { className: "cht-filter-icon" }, icon), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, name), /* @__PURE__ */ react$1.createElement(Icon, {
				name: "caret",
				size: 14
			})))
		}, children), on ? /* @__PURE__ */ react$1.createElement("button", {
			"aria-label": `Clear ${name}`,
			className: "cht-clear",
			onClick: onClear,
			type: "button"
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "x",
			size: 14
		})) : null);
	}
	function Search() {
		const { channel } = usePage();
		const [view, setView] = useView(channel);
		if (view.search === void 0) return null;
		return /* @__PURE__ */ react$1.createElement("div", { className: "cht-row" }, /* @__PURE__ */ react$1.createElement("input", {
			"aria-label": "Search tasks",
			autoFocus: true,
			className: "cht-input cht-search",
			onChange: (event) => setView({ search: event.target.value }),
			onKeyDown: onEscape(() => setView({ search: void 0 })),
			placeholder: "Search tasks",
			value: view.search
		}));
	}
	/** Each shows what is chosen in it. */
	function Filters({ open, slides }) {
		const { channel, state, viewer } = usePage();
		const { person } = useMembers();
		const [{ filters }, setView] = useView(channel);
		const root = react$1.useRef(null);
		const bare = useWidth(root) <= NAMES_WIDTH;
		const set = (change) => setView({ filters: {
			...filters,
			...change
		} });
		const named = (items, ids, icon, gone) => ids.map((id) => {
			const item = items.find((other) => other.id === id);
			return {
				key: id,
				icon: icon(item),
				text: item?.name ?? gone
			};
		});
		return /* @__PURE__ */ react$1.createElement("fieldset", {
			"aria-label": "Filters",
			className: "cht-filters",
			"data-bare": bare || void 0,
			"data-closed": !open || void 0,
			"data-slides": slides || void 0,
			ref: root
		}, /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: filters.assignees.map((pubkey) => ({
				key: pubkey,
				icon: pubkey ? /* @__PURE__ */ react$1.createElement(Face, { person: person(pubkey) }) : /* @__PURE__ */ react$1.createElement(Icon, {
					name: "user",
					size: 14
				}),
				text: !pubkey ? "Unassigned" : pubkey === viewer ? "Me" : person(pubkey).name
			})),
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "user" }),
			name: "Assigned to",
			onClear: () => set({ assignees: [] })
		}, /* @__PURE__ */ react$1.createElement(PeopleChoices, {
			filter: true,
			onChange: (assignees) => set({ assignees }),
			value: filters.assignees
		})), /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: filters.kinds.map((kind) => ({
				key: kind,
				icon: /* @__PURE__ */ react$1.createElement(KindMark, { kind }),
				text: KIND_NAME[kind]
			})),
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "type" }),
			name: "Type",
			onClear: () => set({ kinds: [] })
		}, /* @__PURE__ */ react$1.createElement(KindChoices, {
			keepOpen: true,
			onChoose: (kind) => set({ kinds: toggled(filters.kinds, kind) }),
			value: filters.kinds
		})), /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: filters.priorities.map((priority) => ({
				key: priority,
				icon: /* @__PURE__ */ react$1.createElement(PriorityMark, { priority }),
				text: PRIORITY_NAME[priority]
			})),
			icon: /* @__PURE__ */ react$1.createElement(PriorityBars, { priority: "high" }),
			name: "Priority",
			onClear: () => set({ priorities: [] })
		}, /* @__PURE__ */ react$1.createElement(PriorityChoices, {
			keepOpen: true,
			onChoose: (priority) => set({ priorities: toggled(filters.priorities, priority) }),
			value: filters.priorities
		})), /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: named(state.labels, filters.labels, (label) => label ? /* @__PURE__ */ react$1.createElement(LabelDot, { color: label.color }) : /* @__PURE__ */ react$1.createElement(Icon, {
				name: "tag",
				size: 14
			}), "Deleted label"),
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "tag" }),
			name: "Labels",
			onClear: () => set({ labels: [] })
		}, /* @__PURE__ */ react$1.createElement(LabelChoices, {
			onChange: (labels) => set({ labels }),
			picking: true,
			value: filters.labels
		})), /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: named(state.modules, filters.modules, () => /* @__PURE__ */ react$1.createElement(Icon, {
				name: "module",
				size: 14
			}), "Deleted module"),
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "module" }),
			name: "Module",
			onClear: () => set({ modules: [] })
		}, /* @__PURE__ */ react$1.createElement(ModuleChoices, {
			onChange: (modules) => set({ modules }),
			picking: true,
			value: filters.modules
		})), /* @__PURE__ */ react$1.createElement(Filter, {
			bare,
			chosen: filters.dues.map((due) => ({
				key: due,
				icon: /* @__PURE__ */ react$1.createElement(Icon, {
					name: "calendar",
					size: 14
				}),
				text: DUE_NAME[due]
			})),
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "calendar" }),
			name: "Due",
			onClear: () => set({ dues: [] })
		}, /* @__PURE__ */ react$1.createElement(DuePeriods, {
			onChange: (dues) => set({ dues }),
			value: filters.dues
		})), isFiltered(filters) ? /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-plain cht-clear-all",
			onClick: () => setView({ filters: NO_FILTERS }),
			type: "button"
		}, "Clear all") : null);
	}

// src/ui/Tasks.tsx
/** A channel's tasks, as its tab shows them. */
	/** Room for two lanes and a bit; below it Kanban shows as the list. */
	const KANBAN_WIDTH = 640;
	/** Room for a task next to the board; below it the task takes its place. */
	const BESIDE_WIDTH = 760;
	const PANEL_WIDTH = 360;
	const PANEL_MIN_WIDTH = 300;
	function useConnection(relay) {
		const { session, status } = react$1.useSyncExternalStore(relay.subscribe, relay.snapshot);
		return status === "ready" ? session : void 0;
	}
	/** The channel's board while this is shown, or why there is none. */
	function useBoard(boards, session, channel) {
		const [found, setFound] = react$1.useState({});
		react$1.useEffect(() => {
			if (!session) return;
			try {
				const { board, done } = boards.use(session, channel);
				setFound({ board });
				return done;
			} catch (reason) {
				setFound({ error: messageOf(reason) });
			}
		}, [
			boards,
			session,
			channel
		]);
		return found;
	}
	const today = () => dayOf(/* @__PURE__ */ new Date());
	function useToday() {
		const [day, setDay] = react$1.useState(today);
		react$1.useEffect(() => {
			const timer = setInterval(() => setDay(today()), 6e4);
			return () => clearInterval(timer);
		}, []);
		return day;
	}
	function Tasks({ channel, services }) {
		const { boards, conversation, relay, ui, useSplit } = services;
		const session = useConnection(relay);
		const { board, error } = useBoard(boards, session, channel);
		if (!session || !board) return /* @__PURE__ */ react$1.createElement(Note, { text: error ?? "Connecting…" });
		return /* @__PURE__ */ react$1.createElement(Opened, {
			board,
			boards,
			channel,
			key: channel,
			conversation,
			session,
			ui,
			useSplit
		});
	}
	const Note = ({ children, text }) => /* @__PURE__ */ react$1.createElement(Styled, { className: "cht-root cht-center" }, /* @__PURE__ */ react$1.createElement("p", null, text), children);
	function Opened({ board, boards, channel, conversation, session, ui, useSplit }) {
		const state = react$1.useSyncExternalStore(board.subscribe, board.snapshot);
		const day = useToday();
		const { lanes, tasks } = state;
		const blocked = react$1.useMemo(() => blockedTasks(tasks, lanes), [tasks, lanes]);
		if (state.status === "error" && !state.tasks.length) return /* @__PURE__ */ react$1.createElement(Note, { text: state.error ?? "Couldn't load tasks." }, /* @__PURE__ */ react$1.createElement(ui.Button, {
			onClick: () => void board.retry(),
			size: "sm",
			variant: "subtle"
		}, "Try again"));
		if (state.status === "loading") return /* @__PURE__ */ react$1.createElement(Note, { text: "Loading tasks…" });
		const page = {
			ui,
			conversation,
			session,
			channel,
			viewer: session.viewer ?? "",
			board,
			state,
			today: day,
			blocked,
			openTask: (task) => boards.show({
				channel,
				task
			}),
			closeTask: (task) => {
				if (boards.openTask(channel) === task) boards.show({ channel });
			}
		};
		return /* @__PURE__ */ react$1.createElement(UiContext.Provider, { value: ui }, /* @__PURE__ */ react$1.createElement(PageProvider, { value: page }, /* @__PURE__ */ react$1.createElement(Pages, {
			boards,
			useSplit
		})));
	}
	/** A new task starts as what the person is looking at. */
	const suggested = (filters) => ({
		...filters.kinds.length === 1 ? { kind: filters.kinds[0] } : {},
		...filters.priorities.length === 1 ? { priority: filters.priorities[0] } : {},
		...filters.modules.length === 1 ? { module: filters.modules[0] } : {},
		labels: filters.labels
	});
	function Pages({ boards, useSplit }) {
		const { board, channel, openTask, session, state, today, ui } = usePage();
		const [view, setView] = useView(channel);
		const [display, setDisplay] = useDisplay();
		const { overview } = display;
		const { handle, ref: root } = useSplit(session.scope, `${PLUGIN_ID}.task`, PANEL_WIDTH, PANEL_MIN_WIDTH);
		const width = useWidth(root);
		const [dialog, setDialog] = react$1.useState();
		/** The task whose title is a field on its card. */
		const [renaming, setRenaming] = react$1.useState();
		/** The task whose panel has a form open, and which. */
		const [filling, setFilling] = react$1.useState();
		/** The lane to bring into view once the tasks show. */
		const [sought, setSought] = react$1.useState();
		const [laneDialog, setLaneDialog] = react$1.useState();
		const [menu, setMenu] = react$1.useState();
		const openId = react$1.useSyncExternalStore(boards.subscribe, () => boards.openTask(channel));
		const open = state.tasks.find(({ id }) => id === openId);
		const pointed = menu && state.tasks.find(({ id }) => id === menu.id);
		const wide = width >= KANBAN_WIDTH;
		const beside = width >= BESIDE_WIDTH;
		/** A task in place of the board, for want of room. */
		const alone = open && !beside;
		const search = view.search ?? "";
		const narrowed = isFiltered(view.filters) || !!search.trim();
		const days = DONE_DAYS[display.doneWindow];
		const since = days && Date.now() / 1e3 - days * 86400;
		const shown = state.tasks.filter(({ archived }) => !archived);
		const columns = state.lanes.lanes.filter(({ type }) => !display.hiddenLanes.includes(type)).map((lane) => {
			const all = shown.filter((task) => laneFor(state.lanes, task).id === lane.id);
			const finished = !isUnfinished(lane);
			const wanted = all.filter((task) => matches(task, view.filters, search, {
				finished,
				today
			}));
			const recent = since && finished ? wanted.filter((task) => (task.finishedAt ?? task.updatedAt) > since) : wanted;
			return {
				lane,
				all,
				shown: recent,
				older: wanted.length - recent.length
			};
		});
		const props = {
			columns,
			narrowed,
			onDialog: setLaneDialog,
			onRename: setRenaming,
			renaming,
			selected: open?.id
		};
		const about = session.channels.get?.(channel);
		const joinable = !state.role && about?.visibility === "public";
		const readOnly = state.archived ? "This channel is archived. Its tasks can only be viewed." : joinable ? "Join the channel to add and change tasks." : board.can("editTasks") || board.can("addTasks") ? void 0 : "You can view tasks here.";
		const onAsk = (what, task) => {
			if (what === "rename") return setRenaming(task.id);
			if (what === "delete") return setDialog({
				kind: what,
				task
			});
			openTask(task.id);
			setFilling({
				id: task.id,
				what
			});
		};
		const close = () => setDialog(void 0);
		const nothing = columns.every(({ older, shown }) => !shown.length && !older);
		const kanban = display.layout === "kanban" && wide;
		/** From the Overview to the tasks, as they were last shown. */
		const show = ({ filters, lane }) => {
			setView({
				filters: {
					...NO_FILTERS,
					...filters
				},
				search: void 0
			});
			setDisplay({
				overview: false,
				...filters ? { filters: true } : {}
			});
			setSought(lane);
		};
		react$1.useLayoutEffect(() => {
			if (!sought || overview) return;
			root.current?.querySelector(`[data-lane="${sought}"]`)?.scrollIntoView({
				block: "nearest",
				inline: "nearest"
			});
			setSought(void 0);
		}, [
			overview,
			root,
			sought
		]);
		const above = /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Toolbar, {
			onArchived: () => setDialog({ kind: "archived" }),
			onNew: () => setDialog({ kind: "new" }),
			onPermissions: () => setDialog({ kind: "permissions" }),
			wide
		}), overview ? null : /* @__PURE__ */ react$1.createElement(Search, null), readOnly ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-banner" }, readOnly) : null, state.status === "error" ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-banner" }, state.error, " ", /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-plain",
			onClick: () => void board.retry(),
			type: "button"
		}, "Try again")) : null, state.partial ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-banner" }, "This channel has too many tasks to show all: finished ones are left out.") : null, nothing && narrowed && !kanban && !overview ? /* @__PURE__ */ react$1.createElement("p", { className: "cht-banner" }, "No task matches.") : null, !shown.length && (overview || !wide) ? /* @__PURE__ */ react$1.createElement(ui.EmptyState, {
			description: board.can("addTasks") ? "Add what needs doing. Everyone in the channel sees it." : void 0,
			frame: "none",
			icon: /* @__PURE__ */ react$1.createElement(Icon, {
				name: "task",
				size: 24
			}),
			title: "No tasks yet"
		}) : null);
		return /* @__PURE__ */ react$1.createElement(Styled, {
			className: "cht-root",
			onContextMenu: (event) => {
				const id = event.target.closest("[data-task]")?.dataset.task;
				if (!id || id === renaming) return;
				event.preventDefault();
				setMenu({
					x: event.clientX,
					y: event.clientY,
					id
				});
			},
			onKeyDown: (event) => {
				const { currentTarget: page, target } = event;
				if (event.key !== "Escape" || event.defaultPrevented || !open) return;
				if (!page.contains(target)) return;
				event.stopPropagation();
				const field = target;
				if (field.isContentEditable) return field.blur();
				boards.show({ channel });
				requestAnimationFrame(() => page.querySelector(`[data-task="${open.id}"]`)?.focus({ preventScroll: true }));
			}
		}, /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-pages",
			ref: root
		}, alone ? null : above, /* @__PURE__ */ react$1.createElement("div", {
			className: "cht-work",
			"data-beside": open && beside || void 0
		}, alone ? null : overview ? shown.length ? /* @__PURE__ */ react$1.createElement(Overview, {
			onRename: setRenaming,
			onShow: show,
			renaming,
			selected: open?.id
		}) : null : kanban ? /* @__PURE__ */ react$1.createElement(Kanban, props) : /* @__PURE__ */ react$1.createElement(List, props), open ? /* @__PURE__ */ react$1.createElement(TaskPanel, {
			handle: beside ? handle : null,
			key: open.id,
			filling: filling?.id === open.id ? filling.what : void 0,
			onAsk,
			onFill: (what) => setFilling(what && {
				id: open.id,
				what
			}),
			task: open
		}) : null)), menu && pointed ? /* @__PURE__ */ react$1.createElement(ContextMenu, {
			at: menu,
			key: `${menu.x} ${menu.y}`,
			label: `Task #${pointed.number}`,
			onClose: () => setMenu(void 0)
		}, /* @__PURE__ */ react$1.createElement(TaskMenu, {
			onAsk,
			task: pointed
		})) : null, dialog?.kind === "new" ? /* @__PURE__ */ react$1.createElement(NewTask, {
			from: suggested(overview ? NO_FILTERS : view.filters),
			onClose: close
		}) : null, dialog?.kind === "archived" ? /* @__PURE__ */ react$1.createElement(ArchivedTasks, { onClose: close }) : null, dialog?.kind === "permissions" ? /* @__PURE__ */ react$1.createElement(PermissionsDialog, { onClose: close }) : null, dialog?.kind === "delete" ? /* @__PURE__ */ react$1.createElement(DeleteTask, {
			onClose: close,
			task: dialog.task
		}) : null, /* @__PURE__ */ react$1.createElement(LaneDialogs, {
			dialog: laneDialog,
			onClose: () => setLaneDialog(void 0)
		}));
	}

// src/ui/cards.tsx
/** Tasks in the chat: a link to one, alone or in a sentence, and the message
	* that tells someone they were assigned it. */
	const nothing = () => () => {};
	function useTask({ boards, relay }, { channel, task: id }) {
		const session = useConnection(relay);
		const { board } = useBoard(boards, session, channel);
		const state = react$1.useSyncExternalStore(board?.subscribe ?? nothing, () => board?.snapshot());
		const task = state?.tasks.find((other) => other.id === id);
		const people = task?.assignees ?? [];
		const known = usePeopleOf(session, people);
		const loading = !state || state.status === "loading";
		return {
			...task ? { task } : {},
			...state ? { state } : {},
			missing: loading ? "Loading task…" : state.status === "error" ? "A task you can't see" : state.partial ? "A finished task" : "A task that isn't there any more, or that you can't see",
			person: (pubkey) => ({
				...known(pubkey),
				...state?.roster.get(pubkey) === "bot" ? { agent: true } : {}
			})
		};
	}
	const NO_ONE = {
		profiles: {
			snapshot: () => /* @__PURE__ */ new Map(),
			subscribe: nothing,
			ensure: async () => {}
		},
		media: () => void 0
	};
	const usePeopleOf = (session, pubkeys) => usePeople(session ?? NO_ONE, pubkeys);
	const Where = ({ state, task }) => {
		const lane = laneFor(state.lanes, task);
		if (task.archived) return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "archive",
			size: 14
		}), "Archived");
		return /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(LaneMark, {
			size: 14,
			type: lane.type
		}), /* @__PURE__ */ react$1.createElement("span", { className: "cht-cut" }, lane.name));
	};
	function Due({ state, task }) {
		if (!task.due) return null;
		const today = dayOf(/* @__PURE__ */ new Date());
		const { type } = laneFor(state.lanes, task);
		const late = task.due <= today && type !== "done" && type !== "canceled";
		return /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-chip",
			"data-late": late || void 0
		}, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "calendar",
			size: 12
		}), dayLabel(task.due, today));
	}
	/** The whole card, for a message that is about nothing but the task. */
	function TaskCard({ assigned, onOpen, place, services }) {
		const { missing, person, state, task } = useTask(services, place);
		return /* @__PURE__ */ react$1.createElement(Styled, null, /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-chat-card",
			onClick: onOpen,
			type: "button"
		}, task && state ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement("span", { className: "cht-top" }, /* @__PURE__ */ react$1.createElement(TaskId, { task }), /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, /* @__PURE__ */ react$1.createElement(Where, {
			state,
			task
		}))), /* @__PURE__ */ react$1.createElement("span", { className: "cht-title" }, task.title), task.assignees.length || task.due ? /* @__PURE__ */ react$1.createElement("span", { className: "cht-chips" }, assigned && task.assignees.length ? "Assigned to" : null, task.assignees.map((pubkey) => assigned ? /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-mention",
			key: pubkey
		}, "@", person(pubkey).name) : /* @__PURE__ */ react$1.createElement("span", {
			className: "cht-who",
			key: pubkey
		}, /* @__PURE__ */ react$1.createElement(Face, { person: person(pubkey) }), person(pubkey).name)), /* @__PURE__ */ react$1.createElement(Due, {
			state,
			task
		})) : null) : /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "task",
			size: 14
		}), missing)));
	}
	/** A link in a sentence. The app draws it as a link, and follows it itself
	* where there is no conversation to open the task beside. */
	function TaskLink({ services, url }) {
		const place = taskIn(url);
		const { missing, task } = useTask(services, place);
		return /* @__PURE__ */ react$1.createElement(Styled, {
			as: "span",
			className: "cht-link",
			onClick: (event) => {
				if (event.ctrlKey || event.metaKey || !services.follow(place)) return;
				event.preventDefault();
				event.stopPropagation();
			}
		}, task ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement(KindMark, { kind: task.kind }), " #", task.number, " ", task.title) : missing);
	}
	/** The card below a sentence with a link, in the app's slot of two lines. */
	function SlotCard({ onOpen, services, url }) {
		const place = taskIn(url);
		const { missing, person, state, task } = useTask(services, place);
		return /* @__PURE__ */ react$1.createElement(UiContext.Provider, { value: services.ui }, /* @__PURE__ */ react$1.createElement(Styled, { className: "cht-slot" }, /* @__PURE__ */ react$1.createElement("button", {
			className: "cht-chat-card",
			onClick: () => onOpen(place),
			type: "button"
		}, task && state ? /* @__PURE__ */ react$1.createElement(react$1.Fragment, null, /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, /* @__PURE__ */ react$1.createElement(TaskId, { task }), /* @__PURE__ */ react$1.createElement(Where, {
			state,
			task
		}), task.assignees.slice(0, 3).map((pubkey) => /* @__PURE__ */ react$1.createElement(Face, {
			hint: true,
			key: pubkey,
			person: person(pubkey)
		}))), /* @__PURE__ */ react$1.createElement("span", { className: "cht-title" }, task.title)) : /* @__PURE__ */ react$1.createElement("span", { className: "cht-id" }, /* @__PURE__ */ react$1.createElement(Icon, {
			name: "task",
			size: 14
		}), missing))));
	}
	/** Below the task's card, in its chat, who was told of it is enough. */
	const Told = ({ names }) => /* @__PURE__ */ react$1.createElement(Styled, { className: "cht-chips" }, "Assigned to", names.map((name) => /* @__PURE__ */ react$1.createElement("span", {
		className: "cht-mention",
		key: name
	}, "@", name)));
	/** What the plugin adds to conversations. */
	const chatParts = (services) => ({
		message: {
			id: "task",
			title: "Tasks",
			ownsSurface: true,
			matches: ({ content }) => !!messageTask(content),
			component({ message }) {
				const about = messageTask(message.content);
				if (about?.told.length && message.threadRootId) return /* @__PURE__ */ react$1.createElement(Told, { names: about.told });
				return about ? /* @__PURE__ */ react$1.createElement(TaskCard, {
					assigned: about.told.length > 0,
					onOpen: () => services.follow(about.task),
					place: about.task,
					services
				}) : null;
			}
		},
		link: {
			id: "task",
			title: "Task links",
			matches: (url) => !!taskIn(url),
			component: ({ url }) => /* @__PURE__ */ react$1.createElement(TaskLink, {
				services,
				url
			})
		},
		preview: {
			id: "task",
			title: "Tasks",
			matches: (url) => !!taskIn(url),
			component: ({ open, url }) => /* @__PURE__ */ react$1.createElement(SlotCard, {
				onOpen: (place) => {
					if (!services.follow(place)) open();
				},
				services,
				url
			})
		}
	});

// src/ui/pane.ts
/** Tasks open in the centre, where lanes have room, or in the pane the person
	* last moved them to. The app has no setting for a tab's pane, so this
	* presses its own shortcut for moving one; without it the tab stays at the
	* side. */
	const tabOn = (target) => [...document.querySelectorAll("[role=\"tab\"]")].find((tab) => tab.dataset.tabValue?.endsWith(`:${target}`));
	const paneOf = (tab) => tab.closest("[data-main-workspace]") ? "main" : "side";
	const moveTo = (pane, target) => tabOn(target)?.dispatchEvent(new KeyboardEvent("keydown", {
		key: pane === "main" ? "ArrowLeft" : "ArrowRight",
		altKey: true,
		shiftKey: true,
		bubbles: true,
		cancelable: true
	}));
	/** The panel that ends in the update being made, if one does. */
	let ending;
	function useKeptPane(target) {
		react$1.useLayoutEffect(() => {
			const tab = tabOn(target);
			if (!tab) return;
			const pane = paneOf(tab);
			const kept = displayNow().pane;
			if (ending?.target === target && ending.pane !== pane) {
				if (pane !== kept) setDisplay({ pane });
			} else if (pane !== kept && tab.ariaSelected === "true") queueMicrotask(() => moveTo(kept, target));
			return () => {
				ending = {
					target,
					pane
				};
				queueMicrotask(() => {
					ending = void 0;
				});
			};
		}, [target]);
	}

// src/index.tsx
/** The plugin: a button in each channel's header opens its tasks in a tab in
	* the centre, chats show tasks as cards, and agents get tools to work with
	* them. */
	function apply(ctx) {
		const { conversation, pages, panels, relay } = ctx;
		const ui = ctx.reflect.get("ui");
		if (!ui) throw new Error("Update Buzz to use Channel Tasks.");
		const boards = createBoards();
		ctx.effect(() => () => boards.close());
		const services = {
			boards,
			follow(place) {
				boards.show(place);
				const { channel } = place;
				const beside = ctx.reflect.get("conversationFocus")?.snapshot();
				return panels.requestOpen({
					target: tabOf(channel),
					channelId: beside?.channelId ?? channel
				});
			},
			relay,
			ui,
			useSplit: panels.ui.useSplit,
			conversation
		};
		const icon = /* @__PURE__ */ react$1.createElement(Icon, { name: "task" });
		panels.register({
			id: "tasks",
			title: "Tasks",
			keepOpen: true,
			channelPlacement: "tab",
			tabIcon: () => icon,
			matches: (target) => !!channelOfTab(target),
			channelLauncher: ({ context, open }) => /* @__PURE__ */ react$1.createElement(OpenTasks, {
				channel: context.channelId,
				open,
				relay,
				ui
			}),
			component: function TasksTab({ context, target }) {
				const session = useConnection(relay);
				const channel = channelOfTab(target);
				useKeptPane(target);
				const name = !!context && context.channelId !== channel && channel && session?.channels.get?.(channel)?.name;
				panels.useTabTitle?.(name ? `Tasks · ${name}` : "Tasks", icon);
				return channel ? /* @__PURE__ */ react$1.createElement(Tasks, {
					channel,
					services
				}) : null;
			}
		});
		pages.register({
			id: PAGE$1,
			title: "Tasks",
			layout: "workspace",
			searchable: false,
			route: {
				version: 1,
				validate: (params) => !!placeOf(params)
			},
			component: function TasksPage({ navigation }) {
				const target = navigation?.target;
				const params = target?.params ?? target?.route?.params;
				const place = react$1.useMemo(() => placeOf(params), [params]);
				react$1.useEffect(() => {
					if (place?.task) boards.show(place);
				}, [place]);
				return place ? /* @__PURE__ */ react$1.createElement(Tasks, {
					channel: place.channel,
					services
				}) : /* @__PURE__ */ react$1.createElement(Styled, { className: "cht-root cht-center" }, /* @__PURE__ */ react$1.createElement("p", null, "Open a channel's tasks from its header."));
			}
		});
		const chat = chatParts(services);
		conversation.registerMessage(chat.message);
		conversation.registerLink(chat.link);
		conversation.registerLinkPreview(chat.preview);
		ctx.inject(["agents"], ({ agents }) => addTools(agents));
	}
	const noChannels = () => () => {};
	/** Not in direct messages, nor in archived channels, where the app opens no
	* tabs. */
	function OpenTasks({ channel, open, relay, ui }) {
		const session = useConnection(relay);
		if (!react$1.useSyncExternalStore(session?.channels.subscribeList ?? noChannels, () => {
			const about = session?.channels.get?.(channel);
			return !!about && !about.archived && hasTasks(about.channelType);
		})) return null;
		return /* @__PURE__ */ react$1.createElement(ui.IconButton, {
			"aria-label": "Tasks",
			icon: /* @__PURE__ */ react$1.createElement(Icon, { name: "task" }),
			onClick: () => open(tabOf(channel)),
			size: "sm",
			title: "Tasks"
		});
	}

exports.apply = apply;
return exports;
})({}, React, ReactDOM);
return plugin;
};
export const inject = ["react","relay","panels","pages","conversation"];
export const apply = (ctx) => load(ctx.react).apply(ctx);
