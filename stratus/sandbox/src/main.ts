/** Stratus sandbox - edit in the cloud code pane, then compile. */
export function greet(name: string): string {
  return `Hello from Stratus Cloud, ${name}!`
}

const who = process.env.STRATUS_USER ?? 'cloud engineer'
console.log(greet(who))
console.log('Compiled at', new Date().toISOString())
