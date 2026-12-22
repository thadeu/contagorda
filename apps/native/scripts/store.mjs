#!/usr/bin/env node
//
// Fills in the page of Conta Gorda in App Store Connect, from docs/app-store/pt-BR.md.
//
//   make ios:store           shows what is different, and changes nothing.
//   make ios:store YES=1     sends the differences.
//
// It writes the texts, the addresses, the category, the version, the screenshots and one
// answer of the age rating. It never sends the app to the review: a person does that, on the
// website. App Privacy, the login of the reviewer and the price are done there too.
//
// It needs the key of App Store Connect in .env.release, the same one as release.sh.

import { createHash, createSign } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import { homedir } from 'node:os'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseEnv } from 'node:util'

const native = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const docs = resolve(native, '../../docs/app-store')

const LOCALE = 'pt-BR'
const SCREENSHOTS = { folder: 'iphone-6.9', type: 'APP_IPHONE_67' }
const send = process.argv.includes('--yes')

// part: what the page must say

const tauri = JSON.parse(readFileSync(`${native}/src-tauri/tauri.conf.json`, 'utf8'))
const page = readFileSync(`${docs}/${LOCALE}.md`, 'utf8')

/** The last cell of a row of the table, by the name in the first one. */
function field(name) {
  const row = page.split('\n').find((line) => line.startsWith(`| ${name} |`))

  if (!row) throw new Error(`${LOCALE}.md has no row "${name}"`)

  return row.split('|').at(-2).trim()
}

/** The text under a heading, up to the next one. */
function section(name) {
  const part = page.split(/^## /m).find((text) => text.startsWith(name))

  if (!part) throw new Error(`${LOCALE}.md has no section "${name}"`)

  return part.slice(part.indexOf('\n')).trim()
}

function limited(name, text, limit) {
  const length = [...text].length

  if (length > limit) throw new Error(`${name} has ${length} characters, and the limit is ${limit}`)

  return text
}

const wanted = {
  app: {
    name: limited('Name', field('Name'), 30),
    subtitle: limited('Subtitle', field('Subtitle'), 30),
    privacyPolicyUrl: field('Privacy Policy URL'),
  },

  version: {
    description: limited('Description', section('Description'), 4000),
    keywords: limited('Keywords', field('Keywords'), 100),
    promotionalText: limited('Promotional text', section('Promotional text'), 170),
    supportUrl: field('Support URL'),
    marketingUrl: field('Marketing URL'),
  },

  category: field('Category').toUpperCase(),
}

// part: the API

const env = parseEnv(readFileSync(`${native}/.env.release`, 'utf8'))

for (const name of ['APPLE_API_ISSUER', 'APPLE_API_KEY', 'APPLE_API_KEY_PATH']) {
  if (!env[name]) throw new Error(`${name} is not in apps/native/.env.release`)
}

const keyFile = resolve(native, env.APPLE_API_KEY_PATH.replace(/^(\$HOME|~)(?=\/)/, homedir()))

function token() {
  const encode = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const now = Math.floor(Date.now() / 1000)

  const head = encode({ alg: 'ES256', kid: env.APPLE_API_KEY, typ: 'JWT' })
  const claims = encode({
    iss: env.APPLE_API_ISSUER,
    iat: now,
    exp: now + 15 * 60,
    aud: 'appstoreconnect-v1',
  })

  const signature = createSign('SHA256')
    .update(`${head}.${claims}`)
    .sign({ key: readFileSync(keyFile), dsaEncoding: 'ieee-p1363' })

  return `${head}.${claims}.${signature.toString('base64url')}`
}

const authorization = `Bearer ${token()}`

async function api(method, path, data) {
  const response = await fetch(`https://api.appstoreconnect.apple.com/v1${path}`, {
    method,
    headers: { authorization, 'content-type': 'application/json' },
    body: data && JSON.stringify({ data }),
  })

  const body = response.status === 204 ? {} : await response.json()

  if (!response.ok) {
    const reasons = (body.errors ?? []).map((error) => error.detail ?? error.title)

    throw new Error(`${method} ${path}: ${response.status} ${reasons.join(' / ')}`)
  }

  return body.data
}

// part: compare, then send

let differences = 0

function report(label, from, to) {
  const short = (value) => {
    const text = String(value ?? '(empty)').replace(/\s+/g, ' ')

    return text.length > 60 ? `${text.slice(0, 60)}…` : text
  }

  differences += 1
  console.log(`  ${label}: ${short(from)} -> ${short(to)}`)
}

/** Sends only the attributes that are not already what the page must say. */
async function update(type, record, attributes) {
  const changed = Object.entries(attributes).filter(([name, value]) => record.attributes[name] !== value)

  if (changed.length === 0) return

  for (const [name, value] of changed) report(name, record.attributes[name], value)

  if (!send) return

  await api('PATCH', `/${type}/${record.id}`, {
    type,
    id: record.id,
    attributes: Object.fromEntries(changed),
  })
}

async function updateCategory(info) {
  const current = await api('GET', `/appInfos/${info.id}/primaryCategory`)

  if (current?.id === wanted.category) return

  report('category', current?.id, wanted.category)

  if (!send) return

  await api('PATCH', `/appInfos/${info.id}`, {
    type: 'appInfos',
    id: info.id,
    relationships: { primaryCategory: { data: { type: 'appCategories', id: wanted.category } } },
  })
}

const md5 = (bytes) => createHash('md5').update(bytes).digest('hex')

/** Replaces the whole set when one picture is different, so the order is always ours. */
async function updateScreenshots(localization) {
  const folder = `${docs}/screenshots/${SCREENSHOTS.folder}`

  const files = readdirSync(folder)
    .filter((name) => name.endsWith('.png'))
    .sort()
    .map((name) => ({ name, bytes: readFileSync(`${folder}/${name}`) }))

  const sets = await api('GET', `/appStoreVersionLocalizations/${localization.id}/appScreenshotSets`)
  let set = sets.find((item) => item.attributes.screenshotDisplayType === SCREENSHOTS.type)

  const current = set ? await api('GET', `/appScreenshotSets/${set.id}/appScreenshots`) : []
  const sums = (list) => list.join(' ')

  if (sums(current.map((shot) => shot.attributes.sourceFileChecksum)) === sums(files.map((file) => md5(file.bytes)))) {
    return
  }

  report('screenshots', `${current.length} pictures`, files.map((file) => file.name).join(', '))

  if (!send) return

  set ??= await api('POST', '/appScreenshotSets', {
    type: 'appScreenshotSets',
    attributes: { screenshotDisplayType: SCREENSHOTS.type },
    relationships: {
      appStoreVersionLocalization: { data: { type: localization.type, id: localization.id } },
    },
  })

  for (const shot of current) await api('DELETE', `/appScreenshots/${shot.id}`)

  // One at a time: the order of the uploads is the order on the page.
  for (const file of files) await uploadScreenshot(set, file)
}

async function uploadScreenshot(set, { name, bytes }) {
  const shot = await api('POST', '/appScreenshots', {
    type: 'appScreenshots',
    attributes: { fileName: name, fileSize: bytes.length },
    relationships: { appScreenshotSet: { data: { type: 'appScreenshotSets', id: set.id } } },
  })

  for (const part of shot.attributes.uploadOperations) {
    const response = await fetch(part.url, {
      method: part.method,
      headers: Object.fromEntries(part.requestHeaders.map((header) => [header.name, header.value])),
      body: bytes.subarray(part.offset, part.offset + part.length),
    })

    if (!response.ok) throw new Error(`the upload of ${name} failed: ${response.status}`)
  }

  await api('PATCH', `/appScreenshots/${shot.id}`, {
    type: 'appScreenshots',
    id: shot.id,
    attributes: { uploaded: true, sourceFileChecksum: md5(bytes) },
  })
}

// part: the run

const EDITABLE = ['PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'INVALID_BINARY']
const inLocale = (list) => list.find((item) => item.attributes.locale === LOCALE)

const [app] = await api('GET', `/apps?filter[bundleId]=${tauri.identifier}`)

if (!app) throw new Error(`App Store Connect has no app ${tauri.identifier}`)

const [versions, infos] = await Promise.all([
  api('GET', `/apps/${app.id}/appStoreVersions`),
  api('GET', `/apps/${app.id}/appInfos`),
])

const version = versions.find((item) => EDITABLE.includes(item.attributes.appVersionState))
const info = infos.find((item) => EDITABLE.includes(item.attributes.state))

if (!version || !info) throw new Error('there is no version open for changes: make one on the website first')

const [versionTexts, appTexts, ageRating] = await Promise.all([
  api('GET', `/appStoreVersions/${version.id}/appStoreVersionLocalizations`).then(inLocale),
  api('GET', `/appInfos/${info.id}/appInfoLocalizations`).then(inLocale),
  api('GET', `/appInfos/${info.id}/ageRatingDeclaration`),
])

if (!versionTexts || !appTexts) throw new Error(`the page has no texts in ${LOCALE}: add the language on the website first`)

console.log(`ios: the page of ${app.attributes.name} ${tauri.version}`)

await update('appStoreVersions', version, { versionString: tauri.version })
await update('appInfoLocalizations', appTexts, wanted.app)
await update('appStoreVersionLocalizations', versionTexts, wanted.version)
await updateCategory(info)

// The app opens fixed pages in Safari. It has no browser of its own.
await update('ageRatingDeclarations', ageRating, { unrestrictedWebAccess: false })
await updateScreenshots(versionTexts)

if (differences === 0) console.log('ios: nothing to change.')
else if (send) console.log('ios: sent. The review starts only when you ask for it on the website.')
else console.log('ios: nothing was sent. Send it with make ios:store YES=1')
