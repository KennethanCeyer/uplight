.PHONY: test build export web clean

test:
	bash scripts/test_all.sh

build:
	mkdir -p dist
	up build -O3 -o dist/uplight src/main.up

export: build
	./dist/uplight --export themes
	node scripts/sync-assets.mjs

web:
	cd website && npm run build && npm run verify

clean:
	rm -rf dist website/dist website/.ssr
