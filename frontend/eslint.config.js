import js from '@eslint/js'
import { defineConfig } from 'eslint/config'
import hooks from 'eslint-plugin-react-hooks'
import ts from 'typescript-eslint'

export default defineConfig({
  files: ['**/*.ts', '**/*.tsx'],
  extends: [js.configs.recommended, ts.configs.recommended, hooks.configs.flat.recommended],
})
