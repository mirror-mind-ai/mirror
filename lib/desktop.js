// `mirror-mind/desktop` — the core's library entry for Mirror Desktop. CV24.DS1.
//
// Mirror Desktop hosts this core in its own Node process and imports it from
// `node_modules`, where Node refuses to strip TypeScript types. So this entry
// registers the same type-stripping hook the bins use, and only then imports
// the TypeScript modules -- dynamically, because a static `export ... from
// "./x.ts"` would be loaded before the hook exists.
//
// Everything Desktop may call is re-exported here BY NAME. A name missing from
// this file is not part of the contract, whatever the TypeScript tree holds.
// `DESKTOP_API_VERSION` changes when a name is removed or changes meaning.

import { registerTypeStripping } from "../bin/loader.js";

registerTypeStripping();

const migrationReport = await import("../ts/src/db/migrationReport.ts");
const conversations = await import("../ts/src/conversation/hostCalls.ts");
const reads = await import("../ts/src/conversation/hostReads.ts");
const homes = await import("../ts/src/init/createHome.ts");
const migration = await import("../ts/src/db/migrateHome.ts");
const context = await import("../ts/src/mirror/deliverContext.ts");
const learning = await import("../ts/src/conversation/learnFromConversations.ts");
const journeys = await import("../ts/src/journey/journeyCalls.ts");
const journeyDeletion = await import("../ts/src/journey/journeyDeletion.ts");
const journeyRename = await import("../ts/src/journey/journeyRename.ts");
const personas = await import("../ts/src/persona/personaCalls.ts");
const personaDeletion = await import("../ts/src/persona/personaDeletion.ts");
const personaRename = await import("../ts/src/persona/personaRename.ts");

export const DESKTOP_API_VERSION = 1;
export const inspectMigrationState = migrationReport.inspectMigrationState;

// CV24.DS2: Conversations as calls. Each opens only a `current` database,
// never migrates, and writes through the narrowed Conversation handle.
export const ensureConversation = conversations.ensureConversation;
export const appendConversationMessages = conversations.appendConversationMessages;
export const renameConversation = conversations.renameConversation;
export const rebindConversationJourney = conversations.rebindConversationJourney;
// CR234: delete a Conversation of a Journey, permanently. It is the one
// Conversation call that does not use the narrowed handle: it opens behind the
// pre-write snapshot and keeps a named, verified backup the core never removes.
// A session bound to it is closed; its memories stay, unlinked. CR242: or a
// Conversation held to a persona, named by `personaId` instead of `journeyId`.
export const deleteConversation = conversations.deleteConversation;
export const DatabaseNotCurrentError = conversations.DatabaseNotCurrentError;
export const ConversationCallRejectedError = conversations.ConversationCallRejectedError;

// CV24.DS3: the reads a sidebar is built from. Read-only, `current` homes only.
export const readJourneyTree = reads.readJourneyTree;
// CR217: one Journey's content whole, for a host's briefing panel.
export const readJourney = reads.readJourney;
export const listJourneyConversations = reads.listJourneyConversations;
// CR243: it also answers `personaId`, the persona a Conversation is held to, or null.
export const inspectConversation = reads.inspectConversation;

// CV24.DS4: create a complete, seeded home at an explicit path, all or nothing.
// Writes nothing outside it, never the machine-wide ~/.config/mirror/env.
export const createHome = homes.createHome;
export const CreateHomeRejectedError = homes.CreateHomeRejectedError;

// CV24.DS5: migrate a home on request, applying exactly the pending list the
// person was shown, behind a uniquely named, verified, retained backup.
export const migrateHome = migration.migrateHome;
export const MigrateHomeRejectedError = migration.MigrateHomeRejectedError;

// CV24.DS6: Mirror's context for a host's turn -- the doorman as a call. The
// key is an argument; nothing is read from the environment. A Conversation is
// in Mirror Mode from its first turn. CR244: `namedPersona` beside `journeyId`
// names the persona that answers the turn, in the router's place. CR247: beside `personaId` it names
// the persona that answers one turn of a persona's Conversation, which stays held.
export const deliverMirrorContext = context.deliverMirrorContext;
export const forgetMirrorContext = context.forgetMirrorContext;
export const MirrorContextRejectedError = context.MirrorContextRejectedError;

// CV24.DS7: learn from a host's idle Conversations without ending them -- the
// stretch each gained since it was last learned from. The key is an argument.
// CR241: a Conversation held to a persona is learned from too, each memory and
// task filed under the Journey in motion it concerns, else under none.
export const learnFromConversations = learning.learnFromConversations;
export const LearningRejectedError = learning.LearningRejectedError;

// CV24.DS8: Journeys as calls -- create, edit, move, set a project path,
// delete -- each answering with the tree `readJourneyTree` reads.
export const addJourney = journeys.addJourney;
export const updateJourney = journeys.updateJourney;
export const setJourneyProjectPath = journeys.setJourneyProjectPath;
export const moveJourney = journeys.moveJourney;
export const deleteJourney = journeys.deleteJourney;
export const JourneyCallRejectedError = journeys.JourneyCallRejectedError;

// Delete a Journey with its records, after showing what will go: the preview
// counts every record by rule and answers a digest; the deletion takes that
// digest back, refuses a home that no longer matches it, and runs behind a
// retained, verified backup it names. Rejections are `JourneyCallRejectedError`s.
export const previewJourneyDeletion = journeyDeletion.previewJourneyDeletion;
export const deleteJourneyWithRecords = journeyDeletion.deleteJourneyWithRecords;
// CR227: where the deletion leaves copies that still hold the Journey, for a host
// to say beside the preview: the folder its backup goes to, whether that is
// outside the home, and how many archives there hold it. The receipt has it too.
export const readJourneyDeletionCopies = journeyDeletion.readJourneyDeletionCopies;

// CV9.DS11.US2: rename a Journey. Its slug changes, and every place that names it
// follows in one transaction: its records, its child Journeys' parent, its sessions
// and their modes, its machinery, and extension rows in a journey_id or journey
// column. Words keep the old slug. The preview answers what would follow, by the
// kinds the deletion's preview counts; a new slug that anything already holds is
// refused, naming it. Rejections are `JourneyCallRejectedError`s.
export const previewJourneyRename = journeyRename.previewJourneyRename;
export const renameJourney = journeyRename.renameJourney;

// CR205: a persona read and edited as calls -- its name, prompt, description
// and routing keywords. The default model and the inheritance are read only;
// a persona's image is the host's. Rejections are `PersonaCallRejectedError`s.
export const listPersonas = personas.listPersonas;
export const readPersona = personas.readPersona;
export const updatePersona = personas.updatePersona;
export const PersonaCallRejectedError = personas.PersonaCallRejectedError;

// CR207: a persona created, and deleted after a preview of what goes, behind a
// named backup. History that names it stays; its machinery goes; a Journey's
// default and the sticky default naming it are cleared; an heir refuses.
export const createPersona = personas.createPersona;
export const previewPersonaDeletion = personaDeletion.previewPersonaDeletion;
export const deletePersona = personaDeletion.deletePersona;

// CR248: a persona's id changed, and its name with it when asked, after a
// preview of what moves, behind a named backup. Every place that names it
// follows, heirs and Journey defaults included; an id any place holds is refused.
export const previewPersonaRename = personaRename.previewPersonaRename;
export const renamePersona = personaRename.renamePersona;

// CR238: a persona's briefing, read and written whole: how its desk works,
// carried only on a turn held to the persona. A write refuses a briefing read
// before the last write (`persona_changed`). Deleting the persona deletes it.
export const readPersonaBriefing = personas.readPersonaBriefing;
export const writePersonaBriefing = personas.writePersonaBriefing;

// CR239: record where a persona's desk is -- an existing folder outside the
// Mirror home that no other persona of this home has -- answered by
// `readPersona` and `listPersonas` as `deskPath`. The host proposes the folder;
// the Core never computes one and never touches it.
export const setPersonaDesk = personas.setPersonaDesk;
