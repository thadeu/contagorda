# Native app (Tauri). Called by the root Makefile, but works standalone from here.

.DEFAULT_GOAL := help
SHELL := /bin/bash

YES_FLAG := $(if $(YES),--yes,)

.PHONY: help setup test test-turbo lint typecheck

help:
	@echo "setup test test-turbo lint typecheck"
	@echo "ios:dev ios:prod ios:build ios:release ios:upload ios:store ios:open ios:icon ios:init"

# The Rust version comes from mise.toml at the root, and the iOS targets with it.
setup:
	@echo "-----> pnpm install"
	@pnpm -w install
	@echo "-----> rust (mise)"
	@mise install

test:
	@cd src-tauri && cargo test --quiet

test-turbo: test

lint:
	@cd src-tauri && cargo clippy --quiet --target aarch64-apple-ios-sim -- -D warnings

typecheck:
	@cd src-tauri && cargo check --quiet --target aarch64-apple-ios-sim

ios\:dev:
	@scripts/run.sh $(ARGS)

ios\:prod:
	@scripts/run.sh --production $(ARGS)

ios\:build:
	@scripts/run.sh --build $(ARGS)

ios\:release:
	@scripts/release.sh build $(YES_FLAG)

ios\:upload:
	@scripts/release.sh upload

# The store page, from docs/app-store/pt-BR.md. It only shows the differences without YES=1.
ios\:store:
	@node scripts/store.mjs $(YES_FLAG)

# The Xcode project, to look at signing or capabilities by hand.
ios\:open:
	@open src-tauri/gen/apple/contagorda.xcodeproj

# Every icon of the app, from the one of the PWA.
ios\:icon:
	@scripts/icon.sh

# Makes the Xcode project again from tauri.conf.json (after a change of the id or the name).
ios\:init:
	@pnpm tauri ios init --ci
	@scripts/icon.sh
