import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const blueprintPath = path.resolve(process.cwd(), 'firebase-blueprint.json');
const rulesText = fs.readFileSync(rulesPath, 'utf8');
const blueprint = JSON.parse(fs.readFileSync(blueprintPath, 'utf8'));

test('firestore.rules covers every collection in firebase-blueprint.json with default-deny safety net', () => {
  assert.ok(rulesText.includes("rules_version = '2';"));
  assert.ok(rulesText.includes('match /{document=**} {\n      allow read, write: if false;\n    }'));
  for (const collectionPath of Object.keys(blueprint.firestore)) {
    const cleanMatch = `match ${collectionPath}`;
    assert.ok(
      rulesText.includes(cleanMatch),
      `Missing match block for ${collectionPath}`
    );
  }
});

test('Dirty Dozen security invariants are enforced in firestore.rules', () => {
  // 1 & 2: PII isolation on /users/{userId}
  assert.ok(rulesText.includes('allow get: if isSignedIn() && isValidId(userId) && (isOwner(userId) || isAdmin());'));
  // 3: No blanket list on /users
  assert.ok(!rulesText.includes('allow list: if isSignedIn();'));
  // 4: No admin self-escalation on create
  assert.ok(rulesText.includes("data.role in ['rider', 'captain']"));
  // 5: Shadow field rejection via hasOnly
  assert.ok(rulesText.includes('data.keys().hasOnly('));
  assert.ok(rulesText.includes('affectedKeys().hasOnly('));
  // 6: Identity integrity
  assert.ok(rulesText.includes('data.uid == expectedUid'));
  // 7: Email spoofing guard requires email_verified == true
  assert.ok(rulesText.includes('request.auth.token.email_verified == true'));
  // 8: Immutable role for non-admin updates
  assert.ok(rulesText.includes('incoming().role == existing().role'));
  // 9: Strict server timestamps
  assert.ok(rulesText.includes('incoming().createdAt == request.time'));
  assert.ok(rulesText.includes('incoming().updatedAt == request.time'));
  // 10: ID poisoning guard
  assert.ok(rulesText.includes("id.matches('^[a-zA-Z0-9_\\\\-]+$')"));
  // 11: String size bounds
  assert.ok(rulesText.includes('data.name.size() <= 80'));
  // 12: Admins collection blocks all client writes
  assert.ok(rulesText.includes('allow create, update, delete: if false;'));
});

test('Rider Ratings fields are defined in blueprint and protected against owner tampering in firestore.rules', () => {
  const userProps = blueprint.entities.UserAccount.properties;
  assert.equal(userProps.riderRatingAverage?.type, 'number');
  assert.equal(userProps.riderRatingCount?.type, 'number');
  assert.equal(userProps.riderRatingSum?.type, 'number');

  // Strict bounds in validation helper
  assert.ok(rulesText.includes('data.riderRatingAverage is number && data.riderRatingAverage >= 0 && data.riderRatingAverage <= 5'));
  assert.ok(rulesText.includes('data.riderRatingCount is number && data.riderRatingCount >= 0 && data.riderRatingCount <= 1000000'));
  assert.ok(rulesText.includes('data.riderRatingSum is number && data.riderRatingSum >= 0 && data.riderRatingSum <= 5000000'));

  // Safe initial values on create
  assert.ok(rulesText.includes('incoming().riderRatingAverage == 5.0'));
  assert.ok(rulesText.includes('incoming().riderRatingCount == 0'));
  assert.ok(rulesText.includes('incoming().riderRatingSum == 0'));

  // Owner update affectedKeys must NOT allow rider rating self-inflation
  const ownerUpdateMatch = rulesText.match(
    /isOwner\(userId\)[\s\S]*?affectedKeys\(\)\.hasOnly\(\[([\s\S]*?)\]\)/
  );
  assert.ok(ownerUpdateMatch, 'Owner update affectedKeys block must exist');
  assert.ok(!ownerUpdateMatch[1].includes('riderRatingAverage'));
  assert.ok(!ownerUpdateMatch[1].includes('riderRatingCount'));
  assert.ok(!ownerUpdateMatch[1].includes('riderRatingSum'));
});

test('Owner walletBalance updates are strictly bounded against unlimited self-inflation', () => {
  assert.ok(rulesText.includes('incoming().walletBalance <= existing().walletBalance + 250'));
  assert.ok(rulesText.includes('incoming().walletBalance <= 5000'));
});

test('Live Support Chat collections enforce Master Gate, PII isolation, role integrity, and terminal lock', () => {
  assert.ok(blueprint.entities.SupportChatThread);
  assert.ok(blueprint.entities.SupportChatMessage);
  assert.ok(rulesText.includes('match /support_chats/{chatId}'));
  assert.ok(rulesText.includes('match /support_chats/{chatId}/messages/{messageId}'));
  assert.ok(rulesText.includes('isValidSupportChatThread('));
  assert.ok(rulesText.includes('isValidSupportChatMessage('));
  // Master Gate parent lookup on subcollection
  assert.ok(rulesText.includes('get(/databases/$(database)/documents/support_chats/$(chatId)).data.customerUid == request.auth.uid'));
  assert.ok(rulesText.includes('incoming().customerUid == getAfter(/databases/$(database)/documents/support_chats/$(chatId)).data.customerUid'));
  // Agent role strictly restricted to isAdmin()
  assert.ok(rulesText.includes("incoming().senderRole == 'agent'"));
  // Message size bound matches blueprint (1000 chars)
  assert.ok(rulesText.includes('data.text is string && data.text.size() >= 1 && data.text.size() <= 1000'));
  // Messages are immutable (append-only)
  assert.ok(rulesText.includes('allow update: if false;'));
});

test('Department Employees collection enforces System Administrator full CRUD authority and strict PII isolation', () => {
  assert.ok(blueprint.entities.DepartmentEmployee);
  assert.ok(rulesText.includes('match /department_employees/{employeeId}'));
  assert.ok(rulesText.includes('isValidDepartmentEmployee('));
  assert.ok(rulesText.includes("data.role in ['supervisor', 'operator', 'support', 'auditor']"));
  assert.ok(rulesText.includes('data.notes is string && data.notes.size() <= 240'));
  assert.ok(rulesText.includes('data.addedByUid == expectedCreatorUid'));
  // Ensure list does not leak to non-admins and avoids get/exists lookups
  assert.ok(rulesText.includes('allow get: if isSignedIn() && isValidId(employeeId) && isAdmin();'));
  assert.ok(rulesText.includes('allow delete: if isVerifiedUser() && isValidId(employeeId) && isAdmin();'));
});

test('Rides collection isolates rider/captain/admin and prevents client-side fare or status tampering', () => {
  assert.ok(blueprint.entities.RideRecord);
  assert.ok(rulesText.includes('match /rides/{rideId}'));
  assert.ok(rulesText.includes('isValidRideRecord('));
  // Only rider, assigned captain, or admin may get a ride
  assert.ok(rulesText.includes('existing().riderUid == request.auth.uid'));
  assert.ok(rulesText.includes('existing().captainUid == request.auth.uid'));
  // Fare, distance, surge, status, and PIN verification are locked against client mutation
  assert.ok(rulesText.includes('incoming().status == existing().status'));
  assert.ok(rulesText.includes('incoming().fareAmount == existing().fareAmount'));
  assert.ok(rulesText.includes('incoming().distanceKm == existing().distanceKm'));
  assert.ok(rulesText.includes('incoming().surgeMultiplier == existing().surgeMultiplier'));
  assert.ok(rulesText.includes('incoming().pinVerified == existing().pinVerified'));
  assert.ok(rulesText.includes("affectedKeys().hasOnly(['riderRating', 'updatedAt'])"));
});

test('KYC Submissions, Pricing Config, and SOS Alerts enforce strict role isolation and admin-only approvals', () => {
  assert.ok(blueprint.entities.CaptainKycSubmission);
  assert.ok(blueprint.entities.PricingConfigRecord);
  assert.ok(blueprint.entities.SosAlertRecord);

  // KYC rules: captain creates pending only, admin approves/rejects
  assert.ok(rulesText.includes('match /kyc_submissions/{captainId}'));
  assert.ok(rulesText.includes('isValidCaptainKyc('));
  assert.ok(rulesText.includes("incoming().status == 'pending'"));
  assert.ok(rulesText.includes("existing().status == 'rejected'"));

  // Pricing rules: admin-only writes
  assert.ok(rulesText.includes('match /pricing_config/{configId}'));
  assert.ok(rulesText.includes('isValidPricingConfig('));

  // SOS alerts: participant creates open, admin resolves
  assert.ok(rulesText.includes('match /sos_alerts/{alertId}'));
  assert.ok(rulesText.includes('isValidSosAlert('));
  assert.ok(rulesText.includes("incoming().reporterUid == request.auth.uid"));
  assert.ok(rulesText.includes("affectedKeys().hasOnly(['status', 'resolvedByUid', 'updatedAt'])"));
});

test('Global Country Configs and Service Zones enforce ISO 4217 currency, distance units, and admin-only writes', () => {
  assert.ok(blueprint.entities.CountryConfigRecord);
  assert.ok(blueprint.entities.ServiceZoneRecord);
  assert.ok(rulesText.includes('match /country_configs/{countryCode}'));
  assert.ok(rulesText.includes('match /service_zones/{zoneId}'));
  assert.ok(rulesText.includes('isValidCountryConfig('));
  assert.ok(rulesText.includes('isValidServiceZone('));
  assert.ok(rulesText.includes("data.currency.matches('^[A-Z]{3}$')"));
  assert.ok(rulesText.includes("data.distanceUnit in ['km', 'mi']"));
});






