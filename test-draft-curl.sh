#!/bin/bash
# Simple test script to verify the draft submission fix using direct curl requests

# Test parameters
ASSESSMENT_ID=1
RESPONDENT_ID=100
TOKEN="testtoken123"

# Create a function for making requests
function make_request() {
  local is_draft=$1
  echo "Making request with isDraft=$is_draft"
  
  curl -s -X POST "http://localhost:3000/api/assessments-360/respond/$TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
      "responses": [
        {
          "questionId": 1,
          "rating": "4",
          "comments": "Test comment"
        }
      ],
      "isDraft": '"$is_draft"'
    }'
  
  echo -e "\n"
  
  # Check respondent status
  echo "Checking respondent status:"
  STATUS=$(curl -s -X GET "http://localhost:3000/api/assessments-360/respondent/$RESPONDENT_ID/status")
  echo $STATUS
  echo -e "\n"
}

# First save as draft
echo "=== TEST 1: First draft save ==="
make_request true

# Second save as draft
echo "=== TEST 2: Second draft save ==="
make_request true

# Third save as draft
echo "=== TEST 3: Third draft save ==="
make_request true

# Final submission
echo "=== TEST 4: Final submission ==="
make_request false

echo "Test completed."