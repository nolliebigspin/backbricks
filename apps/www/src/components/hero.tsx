import { Button, BrickStack } from '@backbricks/ui';
import { ArrowRightIcon } from 'lucide-react';

import { site } from '../content/site.ts';
import { ModuleWall } from './module-wall.tsx';

export function Hero() {
  return (
    <section className="overflow-hidden pt-12 pb-20 sm:pt-20 sm:pb-28">
      <div className="mx-auto grid max-w-6xl items-center gap-6 px-6 md:grid-cols-2">
        <div className="hero-copy">
          <p className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
            <span aria-hidden="true" className="h-2 w-4 rounded-xs bg-brand" />
            Open source · {site.status}
          </p>
          <h1 className="mt-6 font-bold">Backend bricks for any website.</h1>
          <div className="mt-6 flex flex-col gap-7">
            <p className="max-w-xl text-lg text-pretty text-muted-foreground">
              Collect form entries, handle private uploads, and publish reviews. Build the interface
              your way and give site owners one dashboard to manage what comes in.
            </p>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <a href="/docs">
                  Get started
                  <ArrowRightIcon data-icon="inline-end" aria-hidden="true" />
                </a>
              </Button>
              <Button asChild size="lg" variant="outline">
                <a href="/docs/self-host">Self-host with Docker</a>
              </Button>
            </div>
          </div>
        </div>
        <BrickStack className="mx-auto w-full max-w-sm md:max-w-none" />
      </div>
      <div className="mt-10 sm:mt-16">
        <ModuleWall />
      </div>
    </section>
  );
}
