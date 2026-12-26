import { CampaignPackage } from '../types/campaign';

/**
 * Default Offline Campaign 1: The Missing Pilgrim (Omega Station, 2185 CE)
 * Full branching narrative graph, multiple skill checks, conditions, and 3 distinct endings.
 */
export const OMEGA_CAMPAIGN: CampaignPackage = {
  manifest: {
    id: 'missing_pilgrim_omega',
    title: 'The Missing Pilgrim',
    author: 'Terminus Protocol Canon Team',
    version: '2.0.0',
    engineVersion: '2.0.0',
    synopsis: 'Omega, 2185 CE. Hired by a Migrant Fleet clan aunt to find Lia\'Vael nar Idenna, a young quarian pilgrim who vanished in District 4 after attempting to fence a locked Blue Suns optical core.',
    era: 'Terminus Systems, 2185 CE',
    startingLocationId: 'omega_dockside',
    startingSceneId: 'scene_dockside_interrogation',
    tags: ['investigation', 'omega', 'quarian', 'turian', 'branching'],
    createdAt: '2026-12-26T00:00:00Z',
  },
  playerDefault: {
    name: 'Vandus Kryze',
    species: 'Turian',
    role: 'Ex-C-Sec Detective (Omega Investigator)',
    background: 'Former Investigation Division officer on the Citadel. Exiled to Omega after refusing to bury an internal affairs probe into corrupt council kickbacks.',
    sidearmName: 'M-6 Carnifex Heavy Pistol',
  },
  factions: {
    eclipse: { name: 'Eclipse Mercenaries', baseReputation: -20 },
    blue_suns: { name: 'Blue Suns', baseReputation: -10 },
    aria_court: { name: 'Omega Administration (Aria)', baseReputation: 10 },
    migrant_fleet: { name: 'Migrant Fleet (Quarians)', baseReputation: 25 },
  },
  characters: {
    doran: {
      id: 'doran',
      name: 'Doran',
      species: 'Volus',
      faction: 'Omega Independent Brokers',
      personality: 'Skittish, profit-driven, paranoid of mercenary retribution.',
      baseDisposition: 0,
    },
    lia_vael: {
      id: 'lia_vael',
      name: 'Lia\'Vael nar Idenna',
      species: 'Quarian',
      faction: 'Migrant Fleet',
      personality: 'Resourceful, determined, terrified of failing her Pilgrimage clan.',
      baseDisposition: 30,
    },
    vorn: {
      id: 'vorn',
      name: 'Captain Vorn',
      species: 'Batarian',
      faction: 'Blue Suns',
      personality: 'Brutal, methodical, obsessed with recovering the encrypted core.',
      baseDisposition: -50,
    },
  },
  locations: {
    omega_dockside: {
      id: 'omega_dockside',
      name: 'Goza Dockside Market',
      station: 'Omega Station',
      description: 'The sulfurous underbelly of Omega docking bays. Smugglers and scrap haulers peddle salvaged mass effect drives under neon holos.',
      defaultBackgroundId: 'omega_market',
      previewUrl: '/src/assets/images/omega_dockside_market_1798302407217.jpg',
    },
    district4: {
      id: 'district4',
      name: 'District 4 Waste Tunnels',
      station: 'Omega Station',
      description: 'Abandoned maintenance conduits where toxic exhaust vents mingle with sewage conduits. Dangerous mercenary gang territory.',
      defaultBackgroundId: 'district4_tunnels',
      previewUrl: '/src/assets/images/district4_tunnels_1798302409032.jpg',
    },
    afterlife: {
      id: 'afterlife',
      name: 'Afterlife Upper Level',
      station: 'Omega Station',
      description: 'The pulsing heart of Omega. Heavy bass reverberates through glass dance floors while Aria T\'Loak watches from her couch.',
      defaultBackgroundId: 'afterlife_bar',
      previewUrl: '/src/assets/images/afterlife_bar_1798302408565.jpg',
    },
  },
  missions: [
    {
      id: 'find_lia_vael',
      title: 'Missing Pilgrim',
      description: 'Track down Lia\'Vael nar Idenna and determine what happened to the Blue Suns optical core.',
      objectives: [
        { id: 'interrogate_doran', text: 'Extract Lia\'Vael\'s last known coordinates from Doran the broker', completed: false },
        { id: 'enter_district4', text: 'Navigate District 4 conduit grid to find the pilgrim', completed: false },
        { id: 'resolve_core', text: 'Decide the fate of the locked Blue Suns optical core', completed: false },
      ],
    },
  ],
  endings: {
    pilgrim_rescued: {
      id: 'pilgrim_rescued',
      title: 'Keelah Se\'lai — Pilgrim Delivered Safe',
      narrative: 'You escort Lia\'Vael nar Idenna past the Blue Suns patrols to an outbound Migrant Fleet scrap shuttle. With her enviro-suit patched and the data core handed over to the Admirals, she completes her Pilgrimage with honor. Her clan aunt sends a hefty bounty of credits, and your reputation as an honorable Turian on lawless Omega grows.',
      tone: 'triumph',
    },
    core_sold: {
      id: 'core_sold',
      title: 'Omega Rule — Credits Over Ideals',
      narrative: 'You seize the Blue Suns optical core and broker it directly to Aria\'s syndicate for 3,000 Credits. Lia\'Vael slips away bitter and suit-punctured, returning to the Fleet in shame. On Omega, surviving another cycle is victory enough—even if the flanging in your mandibles tastes of compromise.',
      tone: 'compromise',
    },
    aria_patron: {
      id: 'aria_patron',
      title: 'The Queen\'s Favor',
      narrative: 'By exposing the Blue Suns\' illegal surveillance tap directly to Aria T\'Loak, you neutralize an impending gang war on the lower decks. Aria marks your biometric profile as a protected asset on Omega: don\'t cross her, and you will never pay dock fees again.',
      tone: 'triumph',
    },
  },
  loreReferences: [23, 45, 88, 112, 189],
  scenes: {
    // 1. Starting scene
    scene_dockside_interrogation: {
      id: 'scene_dockside_interrogation',
      locationId: 'omega_dockside',
      locationName: 'Goza Dockside Market',
      backgroundId: 'omega_market',
      speaker: 'Doran',
      sprites: [
        { id: 'doran', name: 'Doran', expression: 'tense', position: 'right' }
      ],
      narration: 'The Goza Dockside stinks of hydrogen sulfide and burnt eezo coils. Outside his pressurized shipping container, Doran shifts his short bulk, his respiratory suit hissing in rapid pulses as your shadow falls across his ledger pad.',
      dialogue: '"*Hsssh-kkk*... Turian! C-Sec badge or not, you have no jurisdiction on Omega! I deal only in legitimate salvage! If this is about that quarian girl, I told the Blue Suns everything I know!"',
      choices: [
        {
          id: 'opt_intimidate_doran',
          label: '[Intimidate] "The Blue Suns won\'t protect you from my Carnifex."',
          detail: 'Lean forward and let your sub-vocal mandible flanging vibrate with lethal authority.',
          alignment: 'renegade',
          targetSceneId: 'scene_doran_intimidated',
          skillCheck: {
            type: 'intimidate',
            difficulty: 40,
            successSceneId: 'scene_doran_intimidated',
            failureSceneId: 'scene_doran_bribe_demand',
            successNarration: 'Doran recoils against the bulkheads, suit exhaust squealing in terror.',
            failureNarration: 'Doran spots the worn holster catch on your armor and folds his stubby arms.',
          },
        },
        {
          id: 'opt_bribe_doran',
          label: '[Bribe] "200 credits for the nav-tag frequency, broker."',
          detail: 'Slide a standard credit chit across the crate to loosen his tongue without gunfire.',
          alignment: 'tactical',
          targetSceneId: 'scene_doran_bribed',
          conditions: [{ type: 'min_credits', key: 'credits', value: 200 }],
          effects: [{ type: 'modify_credits', value: -200 }],
        },
        {
          id: 'opt_csec_logic',
          label: '[Paragon] "Lia\'Vael is just a kid on Pilgrimage. Help me save her life."',
          detail: 'Appeal to the volus trading clan code and shared civilian safety.',
          alignment: 'paragon',
          targetSceneId: 'scene_doran_convinced',
        },
      ],
    },

    // 2. Doran Intimidated
    scene_doran_intimidated: {
      id: 'scene_doran_intimidated',
      locationId: 'omega_dockside',
      locationName: 'Goza Dockside Market',
      backgroundId: 'omega_market',
      speaker: 'Doran',
      sprites: [
        { id: 'doran', name: 'Doran', expression: 'suspicious', position: 'right' }
      ],
      narration: 'Doran nervously punches a code into his wrist omni-tool. A holo-schematic flits between you, highlighting the drainage maze below District 4.',
      dialogue: '"*Hsssh-kkk*! Mercy, detective! She brought me a Blue Suns courier core—heavy military encryption! I refused to touch it! She ran into District 4 conduit G-14 when Captain Vorn\'s sweep team swept the dock! Here... take her suit frequency: 142.88 MHz!"',
      onEnterEffects: [
        { type: 'add_clue', value: 'Lia\'Vael suit transponder calibrated to 142.88 MHz in District 4 conduit G-14' },
        { type: 'set_flag', key: 'knows_frequency', value: true },
        { type: 'unlock_location', value: 'District 4 Waste Tunnels' },
        { type: 'modify_reputation', key: 'renegade', value: 5 },
      ],
      choices: [
        {
          id: 'opt_proceed_district4',
          label: 'Head into District 4 Maintenance Shafts',
          detail: 'Follow the frequency ping into the mercenary-patrolled slums.',
          alignment: 'tactical',
          targetSceneId: 'scene_district4_approach',
        },
      ],
    },

    // 3. Doran Bribed
    scene_doran_bribed: {
      id: 'scene_doran_bribed',
      locationId: 'omega_dockside',
      locationName: 'Goza Dockside Market',
      backgroundId: 'omega_market',
      speaker: 'Doran',
      sprites: [
        { id: 'doran', name: 'Doran', expression: 'friendly', position: 'right' }
      ],
      narration: 'Doran snaps the credit chit into his pressure gauntlet with a satisfied click of suit relays.',
      dialogue: '"*Hsssh-kkk*... A pleasure doing business with a civil turian! She tried to sell an encrypted Blue Suns optical drive. When Vorn\'s goons showed up, she slipped into maintenance conduit G-14 behind the fuel scrubbers. She has about six hours of suit filters left if they haven\'t ruptured her seals."',
      onEnterEffects: [
        { type: 'add_clue', value: 'Lia\'Vael is hiding in conduit G-14 behind District 4 fuel scrubbers' },
        { type: 'unlock_location', value: 'District 4 Waste Tunnels' },
        { type: 'set_flag', key: 'knows_frequency', value: true },
      ],
      choices: [
        {
          id: 'opt_proceed_district4_bribed',
          label: 'Proceed into District 4 Waste Tunnels',
          detail: 'Move quickly before the Blue Suns sweep team corners her.',
          alignment: 'tactical',
          targetSceneId: 'scene_district4_approach',
        },
      ],
    },

    // 4. Doran Demands Bribe on failed Intimidate
    scene_doran_bribe_demand: {
      id: 'scene_doran_bribe_demand',
      locationId: 'omega_dockside',
      locationName: 'Goza Dockside Market',
      backgroundId: 'omega_market',
      speaker: 'Doran',
      sprites: [
        { id: 'doran', name: 'Doran', expression: 'tense', position: 'right' }
      ],
      narration: 'Doran shakes his helmet stubbornly, knowing Aria\'s guards are within shouting distance.',
      dialogue: '"*Hsssh-kkk*... Your threats ring hollow, ex-officer. You shoot me here, the enforcers will peel your plates off. 150 credits or you can search all of District 4\'s twelve levels alone."',
      choices: [
        {
          id: 'opt_pay_150',
          label: 'Pay 150 credits for the coordinates',
          detail: 'Hand over the credits to get the exact location.',
          alignment: 'tactical',
          targetSceneId: 'scene_doran_bribed',
          conditions: [{ type: 'min_credits', key: 'credits', value: 150 }],
          effects: [{ type: 'modify_credits', value: -150 }],
        },
        {
          id: 'opt_scout_alone',
          label: 'Head into District 4 blind',
          detail: 'Refuse to pay and track the pilgrim through raw detective work.',
          alignment: 'renegade',
          targetSceneId: 'scene_district4_approach',
          effects: [{ type: 'unlock_location', value: 'District 4 Waste Tunnels' }],
        },
      ],
    },

    // 5. Doran Convinced (Paragon)
    scene_doran_convinced: {
      id: 'scene_doran_convinced',
      locationId: 'omega_dockside',
      locationName: 'Goza Dockside Market',
      backgroundId: 'omega_market',
      speaker: 'Doran',
      sprites: [
        { id: 'doran', name: 'Doran', expression: 'friendly', position: 'right' }
      ],
      narration: 'Doran sighs, his respirator valve letting out a prolonged whistle.',
      dialogue: '"*Hsssh-kkk*... You turians always have that stick of duty. Fine. The girl was desperate. Said she found the drive floating near an eezo wreck. She fled into conduit G-14 when Blue Suns spotters approached. Watch out—Vorn set acoustic tripwires in the secondary shafts."',
      onEnterEffects: [
        { type: 'add_clue', value: 'Acoustic tripwires active in District 4 secondary shafts' },
        { type: 'set_flag', key: 'knows_tripwires', value: true },
        { type: 'unlock_location', value: 'District 4 Waste Tunnels' },
        { type: 'modify_reputation', key: 'paragon', value: 5 },
      ],
      choices: [
        {
          id: 'opt_district4_warned',
          label: 'Advance cautiously to District 4',
          detail: 'Use the warning about tripwires to navigate the tunnels safely.',
          alignment: 'tactical',
          targetSceneId: 'scene_district4_approach',
        },
      ],
    },

    // 6. District 4 Approach
    scene_district4_approach: {
      id: 'scene_district4_approach',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [],
      narration: 'District 4 is a cavernous graveyard of rusted conduit pipes, smelling of coolant runoff and burnt insulation. Ahead, flickering red emergency luminaires reveal two heavily armed Blue Suns mercs crouched beside an airlock, laser sights sweeping the darkness.',
      dialogue: '',
      choices: [
        {
          id: 'opt_ambush_mercs',
          label: '[Combat] Ambush the Blue Suns sweep team with your Carnifex',
          detail: 'Overload their shields before they can coordinate fire.',
          alignment: 'tactical',
          targetSceneId: 'scene_combat_resolution',
          skillCheck: {
            type: 'combat',
            difficulty: 50,
            successSceneId: 'scene_combat_victory',
            failureSceneId: 'scene_combat_injury',
            successNarration: 'You fire two pinpoint mass accelerator rounds, collapsing their kinetic barriers before they can trigger their comms.',
            failureNarration: 'A mercenary concussive shot clips your shoulder plate, flaring your shields violently.',
          },
        },
        {
          id: 'opt_tech_bypass',
          label: '[Tech] Hack the airlock pressure vent to blind them with steam',
          detail: 'Use your omni-tool to overload the emergency purge valve.',
          alignment: 'investigate',
          targetSceneId: 'scene_bypass_success',
          skillCheck: {
            type: 'tech',
            difficulty: 45,
            successSceneId: 'scene_bypass_success',
            failureSceneId: 'scene_combat_injury',
            successNarration: 'Superheated steam floods the corridor, scattering the mercenaries in disarray.',
            failureNarration: 'The rusted valve sparks and jams, alerting the mercenaries to your position!',
          },
        },
      ],
    },

    // 7. Combat Victory
    scene_combat_victory: {
      id: 'scene_combat_victory',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [],
      narration: 'Both mercenaries lie unconscious amidst the steam and debris. You recover an encrypted Blue Suns frequency datapad and 350 credits from their tactical vest.',
      dialogue: '',
      onEnterEffects: [
        { type: 'modify_credits', value: 350 },
        { type: 'add_clue', value: 'Blue Suns datapad shows orders signed by Captain Vorn to execute the quarian on sight' },
        { type: 'set_flag', key: 'mercs_defeated', value: true },
      ],
      choices: [
        {
          id: 'opt_find_liavael',
          label: 'Breach the sealed maintenance shaft G-14',
          detail: 'Follow the faint Khelish vocal whispers echoing down the conduit.',
          alignment: 'tactical',
          targetSceneId: 'scene_liavael_encounter',
        },
      ],
    },

    // 8. Combat Injury
    scene_combat_injury: {
      id: 'scene_combat_injury',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [],
      narration: 'You take down the guards with sustained fire, but not before an assault rifle burst shreds your kinetic barriers and scorches your carapace.',
      dialogue: '',
      onEnterEffects: [
        { type: 'modify_barriers', value: -40 },
        { type: 'modify_health', value: -15 },
        { type: 'set_flag', key: 'mercs_defeated', value: true },
      ],
      choices: [
        {
          id: 'opt_find_liavael_injured',
          label: 'Press forward despite the barrier damage',
          detail: 'Enter conduit G-14 with your weapon drawn.',
          alignment: 'tactical',
          targetSceneId: 'scene_liavael_encounter',
        },
      ],
    },

    // 9. Bypass Success
    scene_bypass_success: {
      id: 'scene_bypass_success',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [],
      narration: 'The pressurized steam hisses into the corridor, blinding the mercenary team. You slip past their blind spot like a ghost through Omega\'s arteries without spending a single slug.',
      dialogue: '',
      onEnterEffects: [
        { type: 'modify_reputation', key: 'paragon', value: 5 },
        { type: 'set_flag', key: 'stealth_route', value: true },
      ],
      choices: [
        {
          id: 'opt_find_liavael_stealth',
          label: 'Slip into conduit G-14',
          detail: 'Locate the hiding quarian pilgrim.',
          alignment: 'tactical',
          targetSceneId: 'scene_liavael_encounter',
        },
      ],
    },

    // 10. Lia'Vael Encounter
    scene_liavael_encounter: {
      id: 'scene_liavael_encounter',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Lia\'Vael',
      sprites: [
        { id: 'lia_vael', name: 'Lia\'Vael', expression: 'injured', position: 'right' }
      ],
      narration: 'In the cramped recess of conduit G-14, a young quarian in a purple-tinted enviro-suit brandishes a sparking scrap hydro-spanner. Her breath comes in ragged, wheezing gasps; yellow sealant foam bubbles around a jagged breach on her knee guard.',
      dialogue: '"*Keelah!* Stay back, bosh\'tet! I won\'t let the Blue Suns take this drive! I know what\'s on it... they\'re planning to poison Aria\'s eezo filters!"',
      onEnterEffects: [
        { type: 'add_clue', value: 'Blue Suns optical core contains blueprints for sabotaging Omega eezo filtration system' },
        { type: 'set_flag', key: 'met_liavael', value: true },
        { type: 'unlock_location', value: 'Afterlife Upper Level' },
      ],
      choices: [
        {
          id: 'opt_heal_liavael',
          label: '[Paragon] "I was hired by your clan aunt. Let me seal that suit tear."',
          detail: 'Apply sterile medigel to stop the toxic atmosphere contamination.',
          alignment: 'paragon',
          targetSceneId: 'scene_liavael_saved',
          effects: [
            { type: 'modify_npc_relationship', key: 'lia_vael', value: 30 },
            { type: 'modify_reputation', key: 'paragon', value: 10 },
          ],
        },
        {
          id: 'opt_demand_core',
          label: '[Renegade] "Give me the optical core first, then we talk about your suit."',
          detail: 'Secure the valuable intel before tending to the wounded girl.',
          alignment: 'renegade',
          targetSceneId: 'scene_take_core_force',
          effects: [
            { type: 'modify_npc_relationship', key: 'lia_vael', value: -30 },
            { type: 'modify_reputation', key: 'renegade', value: 10 },
          ],
        },
        {
          id: 'opt_take_to_afterlife',
          label: '[Investigate] "We take this evidence straight to Aria at Afterlife."',
          detail: 'Aria rules Omega; showing her the Blue Suns coup guarantees immunity.',
          alignment: 'investigate',
          targetSceneId: 'scene_afterlife_audience',
        },
      ],
    },

    // 11. Lia'Vael Saved -> Ending 1
    scene_liavael_saved: {
      id: 'scene_liavael_saved',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Lia\'Vael',
      sprites: [
        { id: 'lia_vael', name: 'Lia\'Vael', expression: 'friendly', position: 'right' }
      ],
      narration: 'The medi-gel seals the puncture with a cool, antiseptic sizzle. Lia\'Vael slumps against the bulkhead, her purple visor reflecting genuine relief.',
      dialogue: '"Keelah se\'lai... Aunt Shala was right about you. Take the core to the Migrant Fleet shuttle at Dock 22. If my clan analyzes this military data, my Pilgrimage will provide for thousands of our people."',
      isEnding: true,
      endingId: 'pilgrim_rescued',
      onEnterEffects: [
        { type: 'modify_credits', value: 1200 },
        { type: 'trigger_ending', value: 'pilgrim_rescued' },
      ],
      choices: [],
    },

    // 12. Take Core Force -> Ending 2
    scene_take_core_force: {
      id: 'scene_take_core_force',
      locationId: 'district4',
      locationName: 'District 4 Waste Tunnels',
      backgroundId: 'district4_tunnels',
      speaker: 'Narrator',
      sprites: [],
      narration: 'You wrench the heavy optical core from her trembling fingers. Lia\'Vael glares at you through her misted visor with pure venom before limping toward the lower transit tubes alone. You have the valuable drive in your hands, ready to auction.',
      dialogue: '',
      isEnding: true,
      endingId: 'core_sold',
      onEnterEffects: [
        { type: 'modify_credits', value: 2500 },
        { type: 'trigger_ending', value: 'core_sold' },
      ],
      choices: [],
    },

    // 13. Afterlife Audience -> Ending 3
    scene_afterlife_audience: {
      id: 'scene_afterlife_audience',
      locationId: 'afterlife',
      locationName: 'Afterlife Upper Level',
      backgroundId: 'afterlife_bar',
      speaker: 'Bray',
      sprites: [],
      narration: 'The pulsating bass of Afterlife vibrates through your boots. Bray, Aria\'s trusted batarian enforcer, inspects the decoded optical core on a datapad. Beyond the VIP glass, Aria gives you a slow, approving nod.',
      dialogue: '"The Queen is pleased, detective. The Blue Suns will find their dock leases revoked and their armory purged by nightfall. Omega remembers who keeps its engines burning."',
      isEnding: true,
      endingId: 'aria_patron',
      onEnterEffects: [
        { type: 'modify_credits', value: 1800 },
        { type: 'trigger_ending', value: 'aria_patron' },
      ],
      choices: [],
    },
  },
};
