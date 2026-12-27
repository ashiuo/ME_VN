import { _ as __toESM, a as validateCampaignPackage, c as Wrench, d as Sparkles, f as Plus, g as require_react, h as createLucideIcon, i as exportCampaignToJSON, l as TriangleAlert, m as Download, n as sound, o as require_jsx_runtime, p as Play, r as ENGINE_VERSION, s as X, t as isStandaloneOfflineRuntime, u as Trash2 } from "./index-CU3sLATl.js";
/**
* @license lucide-react v0.546.0 - ISC
*
* This source code is licensed under the ISC license.
* See the LICENSE file in the root directory of this source tree.
*/
var CircleCheckBig = createLucideIcon("circle-check-big", [["path", {
	d: "M21.801 10A10 10 0 1 1 17 3.335",
	key: "yps3ct"
}], ["path", {
	d: "m9 11 3 3L22 4",
	key: "1pflzl"
}]]);
// src/components/CampaignStudio.tsx
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var import_jsx_runtime = require_jsx_runtime();
function createBlankDraft() {
	return {
		manifest: {
			id: `custom_${Date.now().toString(36)}`,
			title: "Untitled Terminus Operation",
			author: "Independent Author",
			version: "1.0.0",
			engineVersion: ENGINE_VERSION,
			synopsis: "An operative uncovers a smuggling ring operating out of Omega's lower decks.",
			era: "Terminus Systems, 2185 CE",
			startingLocationId: "dock_hub",
			startingSceneId: "scene_opening",
			startingCredits: 800,
			maxInventoryCapacity: 24,
			startingItems: [
				"Omni-Tool Scanner",
				"Medi-Gel",
				"M-5 Phalanx"
			],
			tags: ["custom", "offline"],
			createdAt: (/* @__PURE__ */ new Date()).toISOString()
		},
		playerDefault: {
			name: "Kaelen Vey",
			species: "Turian",
			playerClass: "Detective",
			role: "Freelance Investigator",
			background: "Former Citadel security analyst working off-grid.",
			sidearmName: "M-5 Phalanx"
		},
		factions: { local_syndicate: {
			name: "Dockside Syndicate",
			baseReputation: 0
		} },
		characters: { broker_01: {
			id: "broker_01",
			name: "Tarik",
			species: "Volus",
			faction: "Dockside Syndicate",
			personality: "Cautious and transactional.",
			motivations: "Keep credits flowing without mercenary attention.",
			baseDisposition: 0,
			baseTrust: 0,
			baseHostility: 10
		} },
		locations: { dock_hub: {
			id: "dock_hub",
			name: "Docking Bay 9",
			station: "Omega Station",
			description: "A humid freight berth stacked with unmarked eezo crates.",
			defaultBackgroundId: "omega_dockside",
			previewUrl: "/src/assets/images/omega_dockside_market_1798302407217.jpg",
			unlockedByDefault: true
		} },
		missions: [{
			id: "main_op",
			title: "Trace the Cargo",
			description: "Locate the missing courier manifesto inside Docking Bay 9.",
			autoStart: true,
			objectives: [{
				id: "obj_contact",
				text: "Question the dockside broker",
				completed: false
			}, {
				id: "obj_resolve",
				text: "Resolve the cargo handover",
				completed: false
			}]
		}],
		scenes: {
			scene_opening: {
				id: "scene_opening",
				locationId: "dock_hub",
				locationName: "Docking Bay 9",
				backgroundId: "omega_dockside",
				speaker: "Tarik",
				sprites: [{
					id: "broker_01",
					name: "Tarik",
					expression: "tense",
					position: "right"
				}],
				narration: "Yellow caution lights sweep across rusted shipping bulkheads. Your contact waits beside a sealed lockbox.",
				dialogue: "\"*Hsssh*... You're late. Two patrols already swept this deck.\"",
				choices: [{
					id: "c_resolve",
					label: "[Paragon] Secure the manifest peacefully",
					detail: "Offer safe passage in exchange for the cargo log.",
					alignment: "paragon",
					targetSceneId: "scene_ending_ok",
					effects: [{
						type: "complete_objective",
						key: "main_op:obj_contact"
					}, {
						type: "add_clue",
						value: "Manifest links shipment to District 4"
					}]
				}]
			},
			scene_ending_ok: {
				id: "scene_ending_ok",
				locationId: "dock_hub",
				locationName: "Docking Bay 9",
				backgroundId: "omega_dockside",
				speaker: "Narrator",
				sprites: [],
				narration: "With the manifest decrypted and stored on your omni-tool, you disappear cleanly into the station crowd.",
				dialogue: "",
				isEnding: true,
				endingId: "end_resolved",
				onEnterEffects: [
					{
						type: "complete_objective",
						key: "main_op:obj_resolve"
					},
					{
						type: "modify_credits",
						value: 500
					},
					{
						type: "trigger_ending",
						value: "end_resolved"
					}
				],
				choices: []
			}
		},
		endings: { end_resolved: {
			id: "end_resolved",
			title: "Clean Extraction",
			narrative: "You secured the manifest without firing a single mass-accelerator round.",
			tone: "triumph"
		} },
		loreReferences: []
	};
}
function CampaignStudio({ isOpen, onClose, onInstallCampaign }) {
	const [tab, setTab] = import_react.useState("concept");
	const [draft, setDraft] = import_react.useState(() => createBlankDraft());
	const [selectedSceneId, setSelectedSceneId] = import_react.useState("scene_opening");
	const [aiStatus, setAiStatus] = import_react.useState(null);
	const [isAiBusy, setIsAiBusy] = import_react.useState(false);
	const [statusMsg, setStatusMsg] = import_react.useState(null);
	const [newNpcName, setNewNpcName] = import_react.useState("");
	const [newNpcSpecies, setNewNpcSpecies] = import_react.useState("Asari");
	const [newLocName, setNewLocName] = import_react.useState("");
	const [newLocBg, setNewLocBg] = import_react.useState("district4_tunnels");
	const [newMissionTitle, setNewMissionTitle] = import_react.useState("");
	const [newEndingTitle, setNewEndingTitle] = import_react.useState("");
	const [newSceneIdInput, setNewSceneIdInput] = import_react.useState("");
	if (!isOpen) return null;
	const validation = validateCampaignPackage(draft);
	const sceneIds = Object.keys(draft.scenes);
	const activeScene = draft.scenes[selectedSceneId] || draft.scenes[sceneIds[0]];
	const updateManifest = (patch) => {
		setDraft((prev) => ({
			...prev,
			manifest: {
				...prev.manifest,
				...patch
			}
		}));
	};
	const updateScene = (sceneId, updater) => {
		setDraft((prev) => ({
			...prev,
			scenes: {
				...prev.scenes,
				[sceneId]: updater(prev.scenes[sceneId])
			}
		}));
	};
	const handleAddScene = () => {
		const cleanId = (newSceneIdInput.trim() || `scene_${sceneIds.length + 1}`).replace(/[^a-zA-Z0-9_-]/g, "_");
		if (draft.scenes[cleanId]) return;
		const firstLoc = Object.values(draft.locations)[0];
		setDraft((prev) => ({
			...prev,
			scenes: {
				...prev.scenes,
				[cleanId]: {
					id: cleanId,
					locationId: firstLoc?.id || "dock_hub",
					locationName: firstLoc?.name || "Sector",
					backgroundId: firstLoc?.defaultBackgroundId || "omega_dockside",
					speaker: "Narrator",
					sprites: [],
					narration: "Describe what happens in this scene.",
					dialogue: "",
					choices: []
				}
			}
		}));
		setSelectedSceneId(cleanId);
		setNewSceneIdInput("");
	};
	const handleDeleteScene = (id) => {
		if (sceneIds.length <= 1 || id === draft.manifest.startingSceneId) return;
		setDraft((prev) => {
			const nextScenes = { ...prev.scenes };
			delete nextScenes[id];
			return {
				...prev,
				scenes: nextScenes
			};
		});
		const nextFirst = sceneIds.find((s) => s !== id);
		if (nextFirst) setSelectedSceneId(nextFirst);
	};
	const handleAddChoice = (sceneId) => {
		const nextTarget = sceneIds.find((s) => s !== sceneId) || sceneId;
		const newChoice = {
			id: `choice_${Date.now().toString(36)}`,
			label: "New Choice",
			detail: "Describe the consequence or tone.",
			alignment: "tactical",
			targetSceneId: nextTarget
		};
		updateScene(sceneId, (s) => ({
			...s,
			choices: [...s.choices, newChoice]
		}));
	};
	const handleUpdateChoice = (sceneId, idx, patch) => {
		updateScene(sceneId, (s) => ({
			...s,
			choices: s.choices.map((c, i) => i === idx ? {
				...c,
				...patch
			} : c)
		}));
	};
	const handleDeleteChoice = (sceneId, idx) => {
		updateScene(sceneId, (s) => ({
			...s,
			choices: s.choices.filter((_, i) => i !== idx)
		}));
	};
	const handleOptionalAiDraft = async () => {
		if (isStandaloneOfflineRuntime()) {
			setAiStatus("Offline / standalone build detected. AI drafting requires running the local server with GEMINI_API_KEY; manual authoring and export work fully offline.");
			return;
		}
		setIsAiBusy(true);
		setAiStatus(null);
		sound.playChoiceSelect();
		try {
			const planRes = await fetch("/api/gemini/campaign-studio/plan", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					title: draft.manifest.title,
					era: draft.manifest.era,
					setting: Object.values(draft.locations)[0]?.station || "Omega Station",
					protagonistSpecies: draft.playerDefault.species,
					coreConflict: draft.manifest.synopsis
				})
			});
			const planData = await planRes.json();
			if (!planRes.ok || !planData.success || !planData.plan) {
				setAiStatus(planData.error || "AI service unavailable. Continue authoring offline in the Studio tabs.");
				return;
			}
			const assembleRes = await fetch("/api/gemini/campaign-studio/assemble", {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ plan: planData.plan })
			});
			const assembleData = await assembleRes.json();
			if (!assembleRes.ok || !assembleData.success || !assembleData.package) {
				setAiStatus(assembleData.error || "AI scene assembly failed. Review manually in the Studio tabs.");
				return;
			}
			const pkg = assembleData.package;
			setDraft(pkg);
			const firstId = pkg.manifest?.startingSceneId || Object.keys(pkg.scenes || {})[0];
			if (firstId) setSelectedSceneId(firstId);
			setAiStatus("AI drafted a campaign package. Review continuity in Validate before publishing.");
			setTab("validate");
			sound.playCodexPing();
		} catch {
			setAiStatus("Offline / server unreachable. Full manual authoring, validation, and export work locally.");
		} finally {
			setIsAiBusy(false);
		}
	};
	const handlePublishAndPlay = () => {
		if (!validation.valid) {
			setStatusMsg({
				type: "error",
				text: "Resolve validation errors before publishing."
			});
			setTab("validate");
			return;
		}
		const res = onInstallCampaign(draft);
		if (res.ok) {
			sound.playCodexPing();
			setStatusMsg({
				type: "ok",
				text: `Installed "${draft.manifest.title}" offline.`
			});
			onClose();
		} else setStatusMsg({
			type: "error",
			text: res.errors[0] || "Failed to install campaign."
		});
	};
	const handleDownload = () => {
		const json = exportCampaignToJSON(draft);
		const blob = new Blob([json], { type: "application/json" });
		const url = URL.createObjectURL(blob);
		const a = document.createElement("a");
		a.href = url;
		a.download = `${draft.manifest.id}_v${draft.manifest.version}.campaign.json`;
		document.body.appendChild(a);
		a.click();
		a.remove();
		URL.revokeObjectURL(url);
	};
	const tabs = [
		{
			id: "concept",
			label: "Concept"
		},
		{
			id: "world",
			label: "World & NPCs"
		},
		{
			id: "missions",
			label: "Missions"
		},
		{
			id: "scenes",
			label: "Scenes"
		},
		{
			id: "validate",
			label: `Validate (${validation.errors.length})`
		}
	];
	return /* @__PURE__ */ import_jsx_runtime.jsx("div", {
		className: "fixed inset-0 z-[55] flex items-end sm:items-center justify-center bg-black/85 backdrop-blur-sm sm:p-4",
		children: /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
			className: "relative w-full max-w-5xl h-[92dvh] bg-slate-950 border-t-2 sm:border-2 border-cyan-500/60 rounded-t-xl sm:rounded-none sm:me-corner-clip flex flex-col overflow-hidden text-slate-100 shadow-2xl",
			children: [
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "px-4 sm:px-6 py-3 border-b border-slate-800 bg-slate-900/95 flex items-center justify-between gap-2 shrink-0",
					children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
						className: "flex items-center gap-2 min-w-0",
						children: [/* @__PURE__ */ import_jsx_runtime.jsx(Wrench, { className: "w-5 h-5 text-cyan-400 shrink-0" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "min-w-0",
							children: [/* @__PURE__ */ import_jsx_runtime.jsx("h2", {
								className: "font-display font-bold text-base sm:text-lg tracking-wider text-cyan-300 uppercase truncate",
								children: "Campaign Studio"
							}), /* @__PURE__ */ import_jsx_runtime.jsx("p", {
								className: "text-[11px] text-slate-400 truncate",
								children: "Offline-first authoring · Live validation · Portable JSON export"
							})]
						})]
					}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: onClose,
						"aria-label": "Close Campaign Studio",
						className: "min-w-[40px] min-h-[40px] flex items-center justify-center rounded text-slate-400 hover:text-white hover:bg-slate-800",
						children: /* @__PURE__ */ import_jsx_runtime.jsx(X, { className: "w-5 h-5" })
					})]
				}),
				/* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: "flex border-b border-slate-800 bg-slate-950 overflow-x-auto shrink-0",
					children: tabs.map((t) => /* @__PURE__ */ import_jsx_runtime.jsx("button", {
						type: "button",
						onClick: () => setTab(t.id),
						className: `min-h-[42px] px-3.5 sm:px-5 text-xs font-mono uppercase whitespace-nowrap border-b-2 transition-colors ${tab === t.id ? "border-cyan-400 text-cyan-300 bg-cyan-950/30 font-bold" : "border-transparent text-slate-400 hover:text-slate-200"}`,
						children: t.label
					}, t.id))
				}),
				statusMsg && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
					className: `mx-4 mt-3 px-3 py-2 text-xs font-mono rounded border ${statusMsg.type === "ok" ? "bg-emerald-950/50 border-emerald-500/50 text-emerald-200" : "bg-rose-950/50 border-rose-500/50 text-rose-200"}`,
					children: statusMsg.text
				}),
				/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
					className: "flex-1 overflow-y-auto p-4 sm:p-6 space-y-5",
					children: [
						tab === "concept" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-4 max-w-3xl",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "grid grid-cols-1 sm:grid-cols-2 gap-3",
									children: [
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Campaign ID (safe slug)"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											value: draft.manifest.id,
											onChange: (e) => updateManifest({ id: e.target.value.replace(/[^a-zA-Z0-9._:-]/g, "_") }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm font-mono"
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Title"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											value: draft.manifest.title,
											onChange: (e) => updateManifest({ title: e.target.value }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Era"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											value: draft.manifest.era,
											onChange: (e) => updateManifest({ era: e.target.value }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Author"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											value: draft.manifest.author,
											onChange: (e) => updateManifest({ author: e.target.value }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm"
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Starting Scene"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("select", {
											value: draft.manifest.startingSceneId,
											onChange: (e) => updateManifest({ startingSceneId: e.target.value }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm",
											children: sceneIds.map((id) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
												value: id,
												children: id
											}, id))
										})] }),
										/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
											className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
											children: "Starting Credits"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
											type: "number",
											min: 0,
											max: 999999,
											value: draft.manifest.startingCredits ?? 800,
											onChange: (e) => updateManifest({ startingCredits: Math.max(0, parseInt(e.target.value, 10) || 0) }),
											className: "w-full min-h-[40px] bg-slate-900 border border-slate-700 rounded px-3 text-sm font-mono"
										})] })
									]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
									className: "block text-[11px] font-mono text-cyan-400 uppercase mb-1",
									children: "Synopsis / Core Premise"
								}), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
									rows: 3,
									value: draft.manifest.synopsis,
									onChange: (e) => updateManifest({ synopsis: e.target.value }),
									className: "w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm"
								})] }),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-3.5 bg-slate-900/70 border border-slate-800 rounded space-y-3",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
										className: "text-xs font-mono text-amber-400 uppercase",
										children: "Default Protagonist"
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												placeholder: "Name",
												value: draft.playerDefault.name,
												onChange: (e) => setDraft((p) => ({
													...p,
													playerDefault: {
														...p.playerDefault,
														name: e.target.value
													}
												})),
												className: "min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("select", {
												value: draft.playerDefault.species,
												onChange: (e) => setDraft((p) => ({
													...p,
													playerDefault: {
														...p.playerDefault,
														species: e.target.value
													}
												})),
												className: "min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs",
												children: [
													"Turian",
													"Quarian",
													"Salarian",
													"Asari",
													"Krogan",
													"Human"
												].map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", {
													value: s,
													children: s
												}, s))
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												placeholder: "Sidearm",
												value: draft.playerDefault.sidearmName,
												onChange: (e) => setDraft((p) => ({
													...p,
													playerDefault: {
														...p.playerDefault,
														sidearmName: e.target.value
													}
												})),
												className: "min-h-[38px] bg-slate-950 border border-slate-700 rounded px-3 text-xs"
											})
										]
									})]
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "p-3.5 bg-cyan-950/20 border border-cyan-500/30 rounded space-y-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex flex-wrap items-center justify-between gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-xs text-cyan-200",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("strong", { children: "Optional AI Assistant:" }), " Draft scenes into the schema using Gemini (server key required)."]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											disabled: isAiBusy,
											onClick: handleOptionalAiDraft,
											className: "min-h-[38px] px-3.5 bg-cyan-700 hover:bg-cyan-600 disabled:opacity-50 text-white rounded text-xs font-mono uppercase flex items-center gap-1.5",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Sparkles, { className: "w-3.5 h-3.5" }), isAiBusy ? "Drafting..." : "Draft with AI"]
										})]
									}), aiStatus && /* @__PURE__ */ import_jsx_runtime.jsx("p", {
										className: "text-[11px] font-mono text-amber-300",
										children: aiStatus
									})]
								})
							]
						}),
						tab === "world" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
										className: "text-xs font-mono text-cyan-400 uppercase",
										children: [
											"NPC Roster (",
											Object.keys(draft.characters).length,
											")"
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												placeholder: "NPC name",
												value: newNpcName,
												onChange: (e) => setNewNpcName(e.target.value),
												className: "flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("select", {
												value: newNpcSpecies,
												onChange: (e) => setNewNpcSpecies(e.target.value),
												className: "min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2 text-xs",
												children: [
													"Turian",
													"Quarian",
													"Asari",
													"Salarian",
													"Volus",
													"Krogan",
													"Batarian",
													"Human"
												].map((s) => /* @__PURE__ */ import_jsx_runtime.jsx("option", { children: s }, s))
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => {
													if (!newNpcName.trim()) return;
													const id = newNpcName.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `npc_${Date.now()}`;
													setDraft((p) => ({
														...p,
														characters: {
															...p.characters,
															[id]: {
																id,
																name: newNpcName.trim(),
																species: newNpcSpecies,
																faction: "Independent",
																personality: "Pragmatic.",
																baseDisposition: 0
															}
														}
													}));
													setNewNpcName("");
												},
												className: "min-h-[38px] px-3 bg-cyan-600 rounded text-white",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" })
											})
										]
									}),
									Object.values(draft.characters).map((npc) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "p-3 bg-slate-900/70 border border-slate-800 rounded flex items-center justify-between gap-2 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "font-bold text-slate-100",
											children: [
												npc.name,
												" ",
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "font-mono text-[10px] text-slate-400",
													children: [
														"(",
														npc.id,
														")"
													]
												})
											]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-[11px] text-slate-400",
											children: [
												npc.species,
												" · ",
												npc.faction
											]
										})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setDraft((p) => {
												const chars = { ...p.characters };
												delete chars[npc.id];
												return {
													...p,
													characters: chars
												};
											}),
											className: "p-1.5 text-slate-500 hover:text-rose-400",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
										})]
									}, npc.id))
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
										className: "text-xs font-mono text-amber-400 uppercase",
										children: [
											"Locations (",
											Object.keys(draft.locations).length,
											")"
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												placeholder: "Location name",
												value: newLocName,
												onChange: (e) => setNewLocName(e.target.value),
												className: "flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												value: newLocBg,
												onChange: (e) => setNewLocBg(e.target.value),
												className: "min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2 text-xs",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "omega_dockside",
														children: "Dockside"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "district4_tunnels",
														children: "Tunnels"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "afterlife_bar",
														children: "Afterlife"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "citadel_presidium",
														children: "Presidium"
													})
												]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => {
													if (!newLocName.trim()) return;
													const id = newLocName.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `loc_${Date.now()}`;
													setDraft((p) => ({
														...p,
														locations: {
															...p.locations,
															[id]: {
																id,
																name: newLocName.trim(),
																station: "Omega Station",
																description: "Custom campaign sector.",
																defaultBackgroundId: newLocBg,
																previewUrl: "",
																unlockedByDefault: true
															}
														}
													}));
													setNewLocName("");
												},
												className: "min-h-[38px] px-3 bg-amber-600 rounded text-white",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" })
											})
										]
									}),
									Object.values(draft.locations).map((loc) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "p-3 bg-slate-900/70 border border-slate-800 rounded flex items-center justify-between gap-2 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "font-bold text-slate-100",
											children: [
												loc.name,
												" ",
												/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
													className: "font-mono text-[10px] text-slate-400",
													children: [
														"(",
														loc.id,
														")"
													]
												})
											]
										}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "text-[11px] text-slate-400",
											children: loc.defaultBackgroundId
										})] }), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => setDraft((p) => {
												const locs = { ...p.locations };
												delete locs[loc.id];
												return {
													...p,
													locations: locs
												};
											}),
											className: "p-1.5 text-slate-500 hover:text-rose-400",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
										})]
									}, loc.id))
								]
							})]
						}),
						tab === "missions" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 md:grid-cols-2 gap-5",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
										className: "text-xs font-mono text-amber-400 uppercase",
										children: [
											"Missions (",
											draft.missions.length,
											")"
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											placeholder: "New mission title",
											value: newMissionTitle,
											onChange: (e) => setNewMissionTitle(e.target.value),
											className: "flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => {
												if (!newMissionTitle.trim()) return;
												const id = newMissionTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_") || `mission_${Date.now()}`;
												setDraft((p) => ({
													...p,
													missions: [...p.missions, {
														id,
														title: newMissionTitle.trim(),
														description: "Mission objective details.",
														autoStart: true,
														objectives: [{
															id: `${id}_obj1`,
															text: "Complete primary goal",
															completed: false
														}]
													}]
												}));
												setNewMissionTitle("");
											},
											className: "min-h-[38px] px-3 bg-amber-600 rounded text-white",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" })
										})]
									}),
									draft.missions.map((m, idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "p-3 bg-slate-900/70 border border-slate-800 rounded space-y-1 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex justify-between items-center",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-bold text-slate-100",
												children: m.title
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => setDraft((p) => ({
													...p,
													missions: p.missions.filter((_, i) => i !== idx)
												})),
												className: "text-slate-500 hover:text-rose-400",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-[11px] text-slate-400 font-mono",
											children: [
												"ID: ",
												m.id,
												" · ",
												m.objectives.length,
												" objectives"
											]
										})]
									}, m.id))
								]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-3",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("h3", {
										className: "text-xs font-mono text-cyan-400 uppercase",
										children: [
											"Endings (",
											Object.keys(draft.endings).length,
											")"
										]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
											placeholder: "New ending title",
											value: newEndingTitle,
											onChange: (e) => setNewEndingTitle(e.target.value),
											className: "flex-1 min-h-[38px] bg-slate-900 border border-slate-700 rounded px-2.5 text-xs"
										}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
											type: "button",
											onClick: () => {
												if (!newEndingTitle.trim()) return;
												const id = `end_${newEndingTitle.toLowerCase().replace(/[^a-z0-9]+/g, "_")}`;
												setDraft((p) => ({
													...p,
													endings: {
														...p.endings,
														[id]: {
															id,
															title: newEndingTitle.trim(),
															narrative: "Outcome narrative.",
															tone: "triumph"
														}
													}
												}));
												setNewEndingTitle("");
											},
											className: "min-h-[38px] px-3 bg-cyan-600 rounded text-white",
											children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" })
										})]
									}),
									Object.values(draft.endings).map((end) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "p-3 bg-slate-900/70 border border-slate-800 rounded space-y-1 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex justify-between items-center",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
												className: "font-bold text-slate-100",
												children: end.title
											}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
												type: "button",
												onClick: () => setDraft((p) => {
													const e = { ...p.endings };
													delete e[end.id];
													return {
														...p,
														endings: e
													};
												}),
												className: "text-slate-500 hover:text-rose-400",
												children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
											})]
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-[11px] font-mono text-slate-400",
											children: [
												end.id,
												" · ",
												end.tone
											]
										})]
									}, end.id))
								]
							})]
						}),
						tab === "scenes" && activeScene && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "grid grid-cols-1 md:grid-cols-4 gap-4",
							children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "space-y-2",
								children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex gap-1.5",
									children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
										placeholder: "new_scene_id",
										value: newSceneIdInput,
										onChange: (e) => setNewSceneIdInput(e.target.value),
										className: "flex-1 min-w-0 min-h-[36px] bg-slate-900 border border-slate-700 rounded px-2 text-xs font-mono"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
										type: "button",
										onClick: handleAddScene,
										className: "min-h-[36px] px-2.5 bg-cyan-600 rounded text-white shrink-0",
										title: "Add scene",
										children: /* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-4 h-4" })
									})]
								}), /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "space-y-1 max-h-[55dvh] overflow-y-auto",
									children: sceneIds.map((id) => /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: () => setSelectedSceneId(id),
										className: `w-full text-left px-2.5 py-2 rounded text-xs font-mono flex items-center justify-between gap-1 ${activeScene.id === id ? "bg-cyan-950/60 border border-cyan-500/60 text-cyan-200" : "bg-slate-900/60 border border-slate-800 text-slate-400 hover:text-slate-200"}`,
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "truncate",
											children: id
										}), draft.scenes[id].isEnding && /* @__PURE__ */ import_jsx_runtime.jsx("span", {
											className: "text-[9px] text-amber-400",
											children: "END"
										})]
									}, id))
								})]
							}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
								className: "md:col-span-3 space-y-3 bg-slate-900/50 border border-slate-800 p-4 rounded",
								children: [
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "flex items-center justify-between gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "font-mono text-xs text-cyan-300 font-bold",
											children: activeScene.id
										}), activeScene.id !== draft.manifest.startingSceneId && sceneIds.length > 1 && /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
											type: "button",
											onClick: () => handleDeleteScene(activeScene.id),
											className: "text-xs text-rose-400 hover:text-rose-300 flex items-center gap-1",
											children: [/* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" }), " Delete Scene"]
										})]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs",
										children: [
											/* @__PURE__ */ import_jsx_runtime.jsx("input", {
												placeholder: "Speaker",
												value: activeScene.speaker,
												onChange: (e) => updateScene(activeScene.id, (s) => ({
													...s,
													speaker: e.target.value
												})),
												className: "min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5"
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
												value: activeScene.backgroundId,
												onChange: (e) => updateScene(activeScene.id, (s) => ({
													...s,
													backgroundId: e.target.value
												})),
												className: "min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "omega_dockside",
														children: "Omega Dockside"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "district4_tunnels",
														children: "District 4 Tunnels"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "afterlife_bar",
														children: "Afterlife Bar"
													}),
													/* @__PURE__ */ import_jsx_runtime.jsx("option", {
														value: "citadel_presidium",
														children: "Citadel Presidium"
													})
												]
											}),
											/* @__PURE__ */ import_jsx_runtime.jsxs("label", {
												className: "min-h-[38px] flex items-center gap-2 px-2.5 bg-slate-950 border border-slate-700 rounded cursor-pointer",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
													type: "checkbox",
													checked: Boolean(activeScene.isEnding),
													onChange: (e) => updateScene(activeScene.id, (s) => ({
														...s,
														isEnding: e.target.checked,
														endingId: e.target.checked ? s.endingId || Object.keys(draft.endings)[0] : void 0
													}))
												}), /* @__PURE__ */ import_jsx_runtime.jsx("span", { children: "Ending Scene" })]
											})
										]
									}),
									activeScene.isEnding && /* @__PURE__ */ import_jsx_runtime.jsxs("select", {
										value: activeScene.endingId || "",
										onChange: (e) => updateScene(activeScene.id, (s) => ({
											...s,
											endingId: e.target.value
										})),
										className: "w-full min-h-[38px] bg-slate-950 border border-amber-500/40 rounded px-2.5 text-xs",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("option", {
											value: "",
											children: "Select Ending..."
										}), Object.values(draft.endings).map((e) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
											value: e.id,
											children: [
												e.title,
												" (",
												e.id,
												")"
											]
										}, e.id))]
									}),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										className: "block text-[10px] font-mono text-slate-400 uppercase mb-1",
										children: "Narration"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("textarea", {
										rows: 3,
										value: activeScene.narration,
										onChange: (e) => updateScene(activeScene.id, (s) => ({
											...s,
											narration: e.target.value
										})),
										className: "w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-2 text-xs"
									})] }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: [/* @__PURE__ */ import_jsx_runtime.jsx("label", {
										className: "block text-[10px] font-mono text-slate-400 uppercase mb-1",
										children: "Spoken Dialogue"
									}), /* @__PURE__ */ import_jsx_runtime.jsx("input", {
										value: activeScene.dialogue,
										onChange: (e) => updateScene(activeScene.id, (s) => ({
											...s,
											dialogue: e.target.value
										})),
										className: "w-full min-h-[38px] bg-slate-950 border border-slate-700 rounded px-2.5 text-xs"
									})] }),
									/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "space-y-2 pt-2 border-t border-slate-800",
										children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "flex items-center justify-between",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("span", {
												className: "text-[11px] font-mono text-amber-400 uppercase",
												children: [
													"Branching Choices (",
													activeScene.choices.length,
													")"
												]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
												type: "button",
												onClick: () => handleAddChoice(activeScene.id),
												className: "px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white text-xs rounded flex items-center gap-1",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx(Plus, { className: "w-3.5 h-3.5" }), " Add Choice"]
											})]
										}), activeScene.choices.map((c, idx) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "p-2.5 bg-slate-950 border border-slate-800 rounded space-y-2 text-xs",
											children: [/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "flex gap-2",
												children: [/* @__PURE__ */ import_jsx_runtime.jsx("input", {
													value: c.label,
													onChange: (e) => handleUpdateChoice(activeScene.id, idx, { label: e.target.value }),
													className: "flex-1 min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2"
												}), /* @__PURE__ */ import_jsx_runtime.jsx("button", {
													type: "button",
													onClick: () => handleDeleteChoice(activeScene.id, idx),
													className: "text-slate-500 hover:text-rose-400 px-1",
													children: /* @__PURE__ */ import_jsx_runtime.jsx(Trash2, { className: "w-3.5 h-3.5" })
												})]
											}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
												className: "grid grid-cols-1 sm:grid-cols-3 gap-2",
												children: [
													/* @__PURE__ */ import_jsx_runtime.jsx("select", {
														value: c.targetSceneId,
														onChange: (e) => handleUpdateChoice(activeScene.id, idx, { targetSceneId: e.target.value }),
														className: "min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2 font-mono",
														children: sceneIds.map((sid) => /* @__PURE__ */ import_jsx_runtime.jsxs("option", {
															value: sid,
															children: ["→ ", sid]
														}, sid))
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
														value: c.skillCheck?.type || "",
														onChange: (e) => {
															const val = e.target.value;
															handleUpdateChoice(activeScene.id, idx, { skillCheck: val ? {
																type: val,
																difficulty: c.skillCheck?.difficulty || 55,
																successSceneId: c.targetSceneId,
																failureSceneId: activeScene.id
															} : void 0 });
														},
														className: "min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2",
														children: [
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "",
																children: "No Skill Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "combat",
																children: "Combat Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "tech",
																children: "Tech Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "charm",
																children: "Charm Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "intimidate",
																children: "Intimidate Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "investigation",
																children: "Investigation Check"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "biotics",
																children: "Biotics Check"
															})
														]
													}),
													/* @__PURE__ */ import_jsx_runtime.jsxs("select", {
														value: c.effects?.[0]?.type || "",
														onChange: (e) => {
															const val = e.target.value;
															handleUpdateChoice(activeScene.id, idx, { effects: val ? [{
																type: val,
																value: val === "modify_credits" ? 100 : "Logged clue"
															}] : void 0 });
														},
														className: "min-h-[34px] bg-slate-900 border border-slate-700 rounded px-2",
														children: [
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "",
																children: "No Effect"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "add_clue",
																children: "Add Clue"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "modify_credits",
																children: "Modify Credits (+100)"
															}),
															/* @__PURE__ */ import_jsx_runtime.jsx("option", {
																value: "record_decision",
																children: "Record Decision"
															})
														]
													})
												]
											})]
										}, c.id))]
									})
								]
							})]
						}),
						tab === "validate" && /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
							className: "space-y-4 max-w-3xl",
							children: [
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: `p-4 rounded border flex items-start gap-3 ${validation.valid ? "bg-emerald-950/30 border-emerald-500/40 text-emerald-200" : "bg-rose-950/30 border-rose-500/40 text-rose-200"}`,
									children: [validation.valid ? /* @__PURE__ */ import_jsx_runtime.jsx(CircleCheckBig, { className: "w-5 h-5 text-emerald-400 shrink-0 mt-0.5" }) : /* @__PURE__ */ import_jsx_runtime.jsx(TriangleAlert, { className: "w-5 h-5 text-rose-400 shrink-0 mt-0.5" }), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
										className: "text-xs space-y-1",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx("div", {
											className: "font-mono font-bold uppercase",
											children: validation.valid ? "Continuity Check Passed — Ready to Package" : `${validation.errors.length} Blocking Error(s) Found`
										}), /* @__PURE__ */ import_jsx_runtime.jsxs("div", {
											className: "text-slate-300",
											children: [
												validation.stats.sceneCount,
												" scenes · ",
												validation.stats.missionCount,
												" missions · ",
												validation.stats.npcCount,
												" NPCs · ",
												validation.stats.endingCount,
												" endings"
											]
										})]
									})]
								}),
								validation.errors.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "p-3 bg-rose-950/20 border border-rose-500/30 rounded space-y-1 text-xs text-rose-300 font-mono",
									children: validation.errors.map((err, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: ["• ", err] }, i))
								}),
								validation.warnings.length > 0 && /* @__PURE__ */ import_jsx_runtime.jsx("div", {
									className: "p-3 bg-amber-950/20 border border-amber-500/30 rounded space-y-1 text-xs text-amber-300 font-mono",
									children: validation.warnings.map((w, i) => /* @__PURE__ */ import_jsx_runtime.jsxs("div", { children: ["⚠ ", w] }, i))
								}),
								/* @__PURE__ */ import_jsx_runtime.jsxs("div", {
									className: "flex flex-col sm:flex-row gap-3 pt-2",
									children: [/* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										disabled: !validation.valid,
										onClick: handlePublishAndPlay,
										className: "flex-1 min-h-[44px] px-5 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white font-mono text-xs uppercase font-bold rounded flex items-center justify-center gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Play, { className: "w-4 h-4" }), " Install Offline & Launch"]
									}), /* @__PURE__ */ import_jsx_runtime.jsxs("button", {
										type: "button",
										onClick: handleDownload,
										className: "min-h-[44px] px-5 bg-slate-800 hover:bg-slate-700 border border-slate-600 text-cyan-300 font-mono text-xs uppercase font-bold rounded flex items-center justify-center gap-2",
										children: [/* @__PURE__ */ import_jsx_runtime.jsx(Download, { className: "w-4 h-4" }), " Export Portable JSON"]
									})]
								})
							]
						})
					]
				})
			]
		})
	});
}
export { CampaignStudio };
