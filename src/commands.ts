import { Command } from 'commander';
import { SnapshotManager } from './snapshot-manager';
import chalk from 'chalk';
import * as fs from 'fs';
import { diffLines } from 'diff';

export function registerCommands(program: Command): void {
  const manager = new SnapshotManager();

  program
    .command('capture')
    .description('Take a snapshot of current agent state')
    .option('-l, --label <label>', 'Label for the snapshot')
    .option('-m, --memory <json>', 'Agent memory as JSON string')
    .option('-c, --context <json>', 'Context state as JSON string')
    .option('-f, --file <path>', 'Load snapshot data from JSON file')
    .action((options) => {
      try {
        let memory = '{}';
        let context = '{}';
        let metadata = JSON.stringify({
          timestamp: new Date().toISOString(),
          hostname: require('os').hostname()
        });

        if (options.file) {
          if (!fs.existsSync(options.file)) {
            console.error(chalk.red(`Error: File not found: ${options.file}`));
            process.exit(1);
          }
          const content = fs.readFileSync(options.file, 'utf-8');
          const data = JSON.parse(content);
          memory = JSON.stringify(data.memory || {});
          context = JSON.stringify(data.context || {});
          if (data.metadata) {
            metadata = JSON.stringify({ ...JSON.parse(metadata), ...data.metadata });
          }
        }

        if (options.memory) {
          memory = options.memory;
        }
        if (options.context) {
          context = options.context;
        }

        const label = options.label || `Snapshot ${new Date().toISOString()}`;
        const id = manager.capture(label, memory, context, metadata);

        console.log(chalk.green('✓ Snapshot captured successfully!'));
        console.log(chalk.gray(`ID: ${id}`));
        console.log(chalk.gray(`Label: ${label}`));
        console.log(chalk.gray(`Time: ${new Date().toISOString()}`));
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });

  program
    .command('list')
    .description('List all snapshots')
    .option('-n, --limit <number>', 'Maximum number of snapshots to show', '50')
    .option('-j, --json', 'Output as JSON')
    .action((options) => {
      try {
        const limit = parseInt(options.limit, 10);
        const snapshots = manager.listSnapshots(limit);

        if (options.json) {
          console.log(JSON.stringify(snapshots, null, 2));
          return;
        }

        if (snapshots.length === 0) {
          console.log(chalk.yellow('No snapshots found.'));
          return;
        }

        console.log(chalk.bold(`\nSnapshots (${snapshots.length}):\n`));
        console.log(chalk.gray('═'.repeat(80)));

        snapshots.forEach((snap, index) => {
          const date = new Date(snap.timestamp).toLocaleString();
          const memoryPreview = truncate(snap.memory, 40);
          
          console.log(`${chalk.cyan(snap.id)} ${index === 0 ? chalk.gray('[latest]') : ''}`);
          console.log(`  ${chalk.white(snap.label)}`);
          console.log(`  ${chalk.gray(date)} | Memory: ${memoryPreview}`);
          console.log(chalk.gray('─'.repeat(80)));
        });

        console.log('');
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });

  program
    .command('show <id>')
    .description('Display snapshot contents')
    .option('-j, --json', 'Output as JSON')
    .option('-m, --memory-only', 'Show only memory')
    .option('-c, --context-only', 'Show only context')
    .action((id, options) => {
      try {
        const snapshot = manager.getSnapshot(id);

        if (!snapshot) {
          console.error(chalk.red(`Error: Snapshot not found: ${id}`));
          process.exit(1);
        }

        if (options.json) {
          console.log(JSON.stringify(snapshot, null, 2));
          return;
        }

        console.log(chalk.bold(`\nSnapshot: ${snapshot.label}\n`));
        console.log(chalk.gray('═'.repeat(80)));
        console.log(`${chalk.cyan('ID:')} ${snapshot.id}`);
        console.log(`${chalk.cyan('Time:')} ${new Date(snapshot.timestamp).toLocaleString()}`);
        
        if (!options.memoryOnly) {
          console.log(chalk.bold('\nContext:'));
          prettyPrint(snapshot.context);
        }

        if (!options.contextOnly) {
          console.log(chalk.bold('\nMemory:'));
          prettyPrint(snapshot.memory);
        }

        console.log(chalk.bold('\nMetadata:'));
        prettyPrint(snapshot.metadata);
        console.log('');
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });

  program
    .command('diff <id1> <id2>')
    .description('Compare two snapshots')
    .option('-m, --memory', 'Compare memory only')
    .option('-c, --context', 'Compare context only')
    .action((id1, id2, options) => {
      try {
        const snap1 = manager.getSnapshot(id1);
        const snap2 = manager.getSnapshot(id2);

        if (!snap1) {
          console.error(chalk.red(`Error: Snapshot not found: ${id1}`));
          process.exit(1);
        }
        if (!snap2) {
          console.error(chalk.red(`Error: Snapshot not found: ${id2}`));
          process.exit(1);
        }

        console.log(chalk.bold(`\nComparing snapshots:\n`));
        console.log(chalk.gray('═'.repeat(80)));
        console.log(`${chalk.cyan('From:')} ${snap1.label} (${new Date(snap1.timestamp).toLocaleString()})`);
        console.log(`${chalk.cyan('To:')}   ${snap2.label} (${new Date(snap2.timestamp).toLocaleString()})`);
        console.log(chalk.gray('═'.repeat(80)));

        if (!options.context) {
          console.log(chalk.bold('\nMemory diff:'));
          showDiff(snap1.memory, snap2.memory, 'Memory');
        }

        if (!options.memory) {
          console.log(chalk.bold('\nContext diff:'));
          showDiff(snap1.context, snap2.context, 'Context');
        }

        console.log('');
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });

  program
    .command('rewind <id>')
    .description('Export snapshot for agent restore')
    .option('-o, --output <path>', 'Output file path')
    .action((id, options) => {
      try {
        const snapshot = manager.getSnapshot(id);

        if (!snapshot) {
          console.error(chalk.red(`Error: Snapshot not found: ${id}`));
          process.exit(1);
        }

        const outputPath = options.output || `snapshot-${id}.json`;
        const exportData = {
          snapshot: {
            id: snapshot.id,
            label: snapshot.label,
            timestamp: snapshot.timestamp
          },
          restore: {
            memory: JSON.parse(snapshot.memory),
            context: JSON.parse(snapshot.context),
            metadata: JSON.parse(snapshot.metadata)
          }
        };

        fs.writeFileSync(outputPath, JSON.stringify(exportData, null, 2));

        console.log(chalk.green('✓ Snapshot exported successfully!'));
        console.log(chalk.gray(`Output: ${outputPath}`));
        console.log(chalk.gray(`You can use this file to restore agent state.`));
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });

  program
    .command('delete <id>')
    .description('Delete a snapshot')
    .option('-f, --force', 'Skip confirmation')
    .action((id, options) => {
      try {
        const snapshot = manager.getSnapshot(id);

        if (!snapshot) {
          console.error(chalk.red(`Error: Snapshot not found: ${id}`));
          process.exit(1);
        }

        if (!options.force) {
          console.log(chalk.yellow(`This will delete: ${snapshot.label}`));
          console.log(chalk.yellow('Are you sure? (y/N)'));
          
          // Simple readline for confirmation
          const readline = require('readline');
          const rl = readline.createInterface({
            input: process.stdin,
            output: process.stdout
          });

          rl.question('', (answer: string) => {
            rl.close();
            if (answer.toLowerCase() !== 'y') {
              console.log(chalk.gray('Cancelled.'));
              return;
            }
            
            if (manager.deleteSnapshot(id)) {
              console.log(chalk.green('✓ Snapshot deleted.'));
            } else {
              console.error(chalk.red('Failed to delete snapshot.'));
            }
          });
          return;
        }

        if (manager.deleteSnapshot(id)) {
          console.log(chalk.green('✓ Snapshot deleted.'));
        } else {
          console.error(chalk.red('Failed to delete snapshot.'));
        }
      } catch (error: any) {
        console.error(chalk.red(`Error: ${error.message}`));
        process.exit(1);
      }
    });
}

function truncate(str: string, length: number): string {
  if (str.length <= length) return str;
  return str.substring(0, length) + '...';
}

function prettyPrint(str: string): void {
  try {
    const obj = JSON.parse(str);
    console.log(JSON.stringify(obj, null, 2));
  } catch {
    console.log(str);
  }
}

function showDiff(str1: string, str2: string, label: string): void {
  try {
    const obj1 = JSON.parse(str1);
    const obj2 = JSON.parse(str2);
    const lines1 = JSON.stringify(obj1, null, 2).split('\n');
    const lines2 = JSON.stringify(obj2, null, 2).split('\n');
    
    const diff = diffLines(lines1.join('\n'), lines2.join('\n'));
    
    diff.forEach((part) => {
      const color = part.added ? chalk.green : part.removed ? chalk.red : chalk.gray;
      const symbol = part.added ? '+' : part.removed ? '-' : ' ';
      process.stdout.write(color(`${symbol} ${part.value}`));
    });
  } catch (error) {
    console.log(chalk.gray('Cannot diff - not valid JSON'));
  }
}
