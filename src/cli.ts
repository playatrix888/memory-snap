#!/usr/bin/env node

import { Command } from 'commander';
import { registerCommands } from './commands';
import chalk from 'chalk';

const program = new Command();

program
  .name('memory-snap')
  .description('CLI tool for taking and managing AI agent memory snapshots')
  .version('1.0.0');

registerCommands(program);

program.parse(process.argv);
