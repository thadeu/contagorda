# Conta Gorda — root orchestration.
#   make test     every app's suite
#   make check    everything CI runs: lint + typecheck + test
#   make setup    install deps and prepare databases
#
# Each app under apps/ owns a Makefile exposing the same verbs, and this file
# only fans out to them. Apps are discovered by wildcard rather than listed, so
# adding apps/ios joins `make test` by having a Makefile — there is no registry
# here to forget to update.

.DEFAULT_GOAL := help
SHELL := /bin/bash

APPS := $(patsubst apps/%/Makefile,%,$(wildcard apps/*/Makefile))

# The address other devices on the network use to reach this machine.
LAN_IP := $(shell ipconfig getifaddr en0 2>/dev/null || ipconfig getifaddr en1 2>/dev/null || echo localhost)

.PHONY: help up up-with-logs down logs tunnel setup test test-turbo lint typecheck check

help:
	@echo "apps:  $(APPS)"
	@echo "dev:   up up-with-logs down logs tunnel"
	@echo "all:   setup test test-turbo lint typecheck check"
	@echo "one:   test-<app>  lint-<app>  typecheck-<app>  setup-<app>"
	@echo
	@echo "iOS (apps/native, Tauri):"
	@echo "  make ios:dev        pick a phone or a simulator, hot reload, the API of this computer"
	@echo "  make ios:prod       the same, with the API and the sign-in of production"
	@echo "  make ios:build      a release build on a phone (works with no computer)"
	@echo "  make ios:release    build for the App Store, then ask to send it (YES=1: no question)"
	@echo "  make ios:upload     send the last build to App Store Connect (TestFlight)"
	@echo "  make ios:store      compare the store page with docs/app-store (YES=1: send it)"
	@echo "  make ios:open       open the Xcode project"
	@echo "  make ios:icon       make the app icons again from the one of the PWA"
	@echo "  make ios:init       make the Xcode project again from tauri.conf.json"

## ─────────────────────────── device testing ───────────────────────────
#
# An https origin for the phone.
#
# The web platform gates a long list of features behind a secure context —
# navigator.share, the clipboard, crypto.randomUUID, service workers — and only
# https, localhost and 127.0.0.1 qualify. A LAN address does not, so the app
# opened on a phone as http://192.168.x.x loses all of them at once and does it
# silently: the calls are simply undefined.
#
# The tunnel hands out a real https domain, so the phone gets the same platform
# the deployed app will have. The URL changes on every run and an installed PWA
# remembers the origin it came from, so reinstall it after starting a new one.

tunnel:
	@command -v cloudflared >/dev/null || { echo "cloudflared não encontrado — brew install cloudflared"; exit 1; }
	@echo "-----> https para o PWA em :5173 (reinstale o app no iPhone com a URL nova)"
	@cloudflared tunnel --url http://localhost:5173

## ─────────────────────────── iOS ───────────────────────────
#
# The native app lives in apps/native and owns these targets: this file only
# forwards them, so `make ios:dev` works from the root and from apps/native.

IOS_TARGETS := ios\:dev ios\:prod ios\:build ios\:release ios\:upload ios\:store ios\:open ios\:icon ios\:init

$(IOS_TARGETS):
	@$(MAKE) --no-print-directory -C apps/native $@ ARGS="$(ARGS)" YES="$(YES)"

## ─────────────────────────── dev stack ───────────────────────────
#
# Postgres runs in compose; the API and the PWA run on the host through
# overmind. They are what you edit, and a container in the way buys nothing —
# while the database is the one piece whose exact version matters (18, for
# uuidv7()) and is worth pinning in an image.
#
# Postgres listens on 5433 so it does not collide with one you already run.

up:
	@echo "-----> postgres 18 on 127.0.0.1:5433"
	@docker compose up -d

# Everything, with both logs interleaved. Ctrl-C stops the API and the PWA;
# Postgres stays up, since it holds the data you are working against — `make
# down` is what stops it.
up-with-logs: up
	@command -v overmind >/dev/null || { echo "overmind not installed (brew install overmind)"; exit 1; }
	@test -f apps/rapi/.env || { echo "-----> create apps/rapi/.env: cp apps/rapi/.env.example apps/rapi/.env"; exit 1; }
	@# Both bind 0.0.0.0 (rails -b, vite --host) so another device on the same
	@# network can reach them. Remember a LAN address is not a secure context —
	@# `make tunnel` is what gives the phone the full platform.
	@echo "-----> api http://$(LAN_IP):3000  ·  pwa http://$(LAN_IP):5173"
	@overmind start -f Procfile.dev

down:
	@docker compose down

logs:
	@docker compose logs -f postgres

setup: up $(addprefix setup-,$(APPS))

test: $(addprefix test-,$(APPS))

# Explicit, so the test-% pattern cannot read "turbo" as an app name. The
# per-app rule below is `turbo-%` rather than `test-turbo-%` for the same
# reason: `test-turbo-pwa` matches test-% too, and make resolves that collision
# in a way that is not worth relying on.
test-turbo: $(addprefix turbo-,$(APPS))

lint: $(addprefix lint-,$(APPS))

typecheck: $(addprefix typecheck-,$(APPS))

check: lint typecheck test

# Per-app escape hatch: `make test-rapi`, `make lint-pwa`.
#
# These patterns treat whatever follows the dash as an app name, so a typo or a
# new verb shows up as a missing directory. `guard` turns that into a sentence
# instead of make's "No such file or directory".
.PHONY: setup-% test-% turbo-% lint-% typecheck-%

guard = @test -d apps/$(1) || { echo "no such app: apps/$(1)  (apps: $(APPS))"; exit 1; }

setup-%:
	$(call guard,$*)
	@echo "-----> setup $*"
	@$(MAKE) --no-print-directory -C apps/$* setup

test-%:
	$(call guard,$*)
	@echo "-----> test $*"
	@$(MAKE) --no-print-directory -C apps/$* test

turbo-%:
	$(call guard,$*)
	@echo "-----> test-turbo $*"
	@$(MAKE) --no-print-directory -C apps/$* test-turbo

lint-%:
	$(call guard,$*)
	@echo "-----> lint $*"
	@$(MAKE) --no-print-directory -C apps/$* lint

typecheck-%:
	$(call guard,$*)
	@echo "-----> typecheck $*"
	@$(MAKE) --no-print-directory -C apps/$* typecheck
