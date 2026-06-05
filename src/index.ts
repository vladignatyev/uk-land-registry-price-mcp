#!/usr/bin/env node
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';

// MCP server for UK HM Land Registry "Price Paid" sold-price data. One tool,
// backed by an Apify actor. Requires APIFY_TOKEN in the environment.

const ACTOR_ID = 'PZ9zaosMUQq1ui2ok'; // uk-land-registry-scraper (apify.com/vladignatyev)

async function runActor(input: Record<string, unknown>): Promise<unknown[]> {
    const token = process.env.APIFY_TOKEN;
    if (!token) throw new Error('APIFY_TOKEN environment variable is required (get one at https://console.apify.com/account/integrations).');
    const url = `https://api.apify.com/v2/acts/${ACTOR_ID}/run-sync-get-dataset-items?clean=true&token=${encodeURIComponent(token)}`;
    const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
    if (!res.ok) throw new Error(`Apify run failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
    return (await res.json()) as unknown[];
}

const server = new McpServer({ name: 'uk-land-registry-price-mcp', version: '0.1.0' });

server.tool(
    'get_uk_sold_prices',
    'UK sold house prices from HM Land Registry Price Paid Data (open data, uncapped). Filter by postcode/town/county/year/type/price/date. Modes: monitor (newest sold), bulk (per year), postcodes (full history per postcode).',
    {
        mode: z.enum(['monitor', 'bulk', 'postcodes']).default('bulk').describe('monitor=newest sold; bulk=per year; postcodes=per-postcode full history'),
        years: z.array(z.string()).optional().describe('bulk mode, e.g. ["2025"]; "complete" = full ~28M-row history'),
        postcodes: z.array(z.string()).optional().describe('postcodes mode, e.g. ["SW1A 1AA"]'),
        county: z.string().optional().describe('e.g. GREATER LONDON'),
        town: z.string().optional(),
        district: z.string().optional(),
        postcodeArea: z.string().optional().describe('prefix, e.g. SW1A, M'),
        propertyType: z.enum(['detached', 'semi-detached', 'terraced', 'flat', 'other']).optional(),
        minPrice: z.number().optional(),
        maxPrice: z.number().optional(),
        fromDate: z.string().optional().describe('YYYY-MM-DD'),
        toDate: z.string().optional().describe('YYYY-MM-DD'),
        maxItems: z.number().int().min(1).max(2000).default(100),
    },
    async (args) => {
        try {
            const rows = await runActor(args as Record<string, unknown>);
            return { content: [{ type: 'text' as const, text: JSON.stringify(rows, null, 2) }] };
        } catch (e) {
            return { isError: true, content: [{ type: 'text' as const, text: `Error: ${e instanceof Error ? e.message : String(e)}` }] };
        }
    },
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.error('uk-land-registry-price-mcp running (stdio). Tool: get_uk_sold_prices.');
