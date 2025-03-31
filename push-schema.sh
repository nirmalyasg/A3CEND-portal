#!/bin/bash

# Create a temporary .drizzlerc file to avoid interactive prompts
echo '{"version":"5","autoConfirm":true}' > .drizzlerc

echo "Running db:push to create missing tables..."

# Execute the db:push command and capture output
npm run db:push

# Cleanup
rm -f .drizzlerc

echo "Schema push completed."