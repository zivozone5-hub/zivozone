#!/usr/bin/env bash
# One-time setup, run by the project owner in Google Cloud Shell.
# Lets .github/workflows/deploy.yml (main branch only) publish Firebase Hosting.
# Creates no key or password, and gives no access to users or the database.
set -euo pipefail

main() {
  local project=zivozone-fc6ed number=169366383094
  local repo=zivozone5-hub/zivozone repo_id=1359191094
  local account="github-deploy@${project}.iam.gserviceaccount.com"
  local workflow="${repo}/.github/workflows/deploy.yml@refs/heads/main"
  local pool="projects/${number}/locations/global/workloadIdentityPools/github"

  echo "1/5 checking the project"
  local actual
  if ! actual=$(gcloud projects describe "$project" --format='value(projectNumber)'); then
    echo "This Google account cannot open ${project}. Switch to the account that owns Firebase and try again."
    exit 1
  fi
  [ "$actual" = "$number" ] || { echo "Unexpected project number: $actual"; exit 1; }

  echo "2/5 enabling services"
  gcloud services enable iam.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
    cloudresourcemanager.googleapis.com firebasehosting.googleapis.com --project="$project" --quiet

  echo "3/5 creating the deploy account"
  gcloud iam service-accounts describe "$account" --project="$project" >/dev/null 2>&1 ||
    gcloud iam service-accounts create github-deploy --project="$project" --display-name="GitHub deploy (Hosting only)"
  local role
  for role in roles/firebasehosting.admin roles/serviceusage.apiKeysViewer roles/serviceusage.serviceUsageConsumer; do
    retry gcloud projects add-iam-policy-binding "$project" --member="serviceAccount:${account}" \
      --role="$role" --condition=None --quiet --format=none
  done

  echo "4/5 trusting the deploy workflow"
  gcloud iam workload-identity-pools describe github --project="$project" --location=global >/dev/null 2>&1 ||
    gcloud iam workload-identity-pools create github --project="$project" --location=global --display-name="GitHub"
  gcloud iam workload-identity-pools providers describe zivozone --project="$project" --location=global \
    --workload-identity-pool=github >/dev/null 2>&1 ||
    retry gcloud iam workload-identity-pools providers create-oidc zivozone --project="$project" --location=global \
      --workload-identity-pool=github --issuer-uri="https://token.actions.githubusercontent.com" \
      --attribute-mapping="google.subject=assertion.sub,attribute.repository_id=assertion.repository_id" \
      --attribute-condition="assertion.repository_id=='${repo_id}' && assertion.workflow_ref=='${workflow}'"

  echo "5/5 linking them"
  retry gcloud iam service-accounts add-iam-policy-binding "$account" --project="$project" \
    --role=roles/iam.workloadIdentityUser --quiet --format=none \
    --member="principalSet://iam.googleapis.com/${pool}/attribute.repository_id/${repo_id}"

  echo
  echo "DONE - ZIVOZONE deploy access is ready."
}

# New accounts take a few seconds to become visible to other Google services.
retry() {
  local n
  for n in 1 2 3 4 5; do
    "$@" && return 0
    echo "  waiting for Google (${n}/5)"
    sleep 8
  done
  return 1
}

main "$@"
