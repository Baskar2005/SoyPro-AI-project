import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SERVICES_DIR = path.resolve(__dirname, '../../services');

function runPythonScript(scriptRelativePath, payload) {
  return new Promise((resolve, reject) => {
    const scriptPath = path.join(SERVICES_DIR, scriptRelativePath);
    const pyCmd = process.env.PYTHON_BIN || 'python';
    const child = spawn(pyCmd, [scriptPath], { stdio: ['pipe', 'pipe', 'pipe'] });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => { stdout += chunk.toString(); });
    child.stderr.on('data', (chunk) => { stderr += chunk.toString(); });

    child.on('error', (err) => reject(err));
    child.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(`Python service exited with ${code}: ${stderr || stdout}`));
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (parseErr) {
        reject(new Error(`Invalid JSON from Python service: ${parseErr.message}`));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

export function runForecastModel(history, horizonDays = 30) {
  return runPythonScript('ml_forecasting/forecast.py', { history, horizonDays });
}

export function runOptimizationModel(params) {
  return runPythonScript('optimization/optimize.py', params);
}
