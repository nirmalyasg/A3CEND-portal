#!/bin/bash

# Create the data access policy for OpenSearch collection
aws opensearchserverless create-access-policy \
  --name "bedrock-kb-access" \
  --type "data" \
  --description "Allow Bedrock to access the knowledge base collection" \
  --policy "[{\"Description\":\"Allow Bedrock access to collection\",\"Rules\":[{\"ResourceType\":\"index\",\"Resource\":[\"index/a3cend-kb/a3cend_vector_index\"],\"Permission\":[\"aoss:CreateCollectionItems\",\"aoss:DeleteCollectionItems\",\"aoss:UpdateCollectionItems\",\"aoss:DescribeCollectionItems\"]}],\"Principal\":[\"arn:aws:iam::127214174035:role/BedrockAgentRole\"]}]"

# Verify the policy was created
aws opensearchserverless list-access-policies --type data

echo "OpenSearch access policy setup complete. Now update the knowledge base configuration to use:"
echo "Collection: a3cend-kb"
echo "Vector index: a3cend_vector_index"
echo "Field mappings:"
echo "  - Text field: text"
echo "  - Vector field: vector_embedding"
echo "  - Metadata field: metadata"