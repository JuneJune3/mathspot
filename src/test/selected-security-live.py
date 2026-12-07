"""Live security regression checks; creates and removes only its test account."""
import os
import secrets
import uuid
import requests

origin = os.environ['SUPABASE_URL']
key = os.environ['SUPABASE_SERVICE_ROLE_KEY']
admin_headers = {'apikey': key}
if not key.startswith('sb_'):
    admin_headers['Authorization'] = f'Bearer {key}'
password = secrets.token_urlsafe(32)
email = f'security-test-{uuid.uuid4()}@example.com'
user_id = None
try:
    response = requests.post(f'{origin}/auth/v1/admin/users', headers=admin_headers,
                             json={'email': email, 'password': password, 'email_confirm': True}, timeout=20)
    response.raise_for_status()
    user_id = response.json()['id']
    response = requests.post(f'{origin}/auth/v1/token?grant_type=password', headers=admin_headers,
                             json={'email': email, 'password': password}, timeout=20)
    response.raise_for_status()
    member_headers = {'apikey': key, 'Authorization': 'Bearer ' + response.json()['access_token'],
                      'Prefer': 'return=representation'}
    row = {'title': 'Security regression test', 'kind': 'file', 'status': 'pending',
           'submitted_by': user_id, 'file_path': f'{user_id}/game.html'}
    response = requests.post(f'{origin}/rest/v1/game_submissions', headers=member_headers, json=row, timeout=20)
    assert response.status_code == 201, 'Own file submission failed'
    submission_id = response.json()[0]['id']
    other = str(uuid.uuid4())
    invalid = {**row, 'file_path': f'{other}/game.html'}
    response = requests.post(f'{origin}/rest/v1/game_submissions', headers=member_headers, json=invalid, timeout=20)
    assert response.status_code >= 400, 'Cross-owner file submission allowed'
    response = requests.patch(f'{origin}/rest/v1/game_submissions?id=eq.{submission_id}', headers=member_headers,
                              json={'file_path': f'{other}/game.html'}, timeout=20)
    assert response.status_code >= 400, 'Cross-owner file edit allowed'
    response = requests.get(f'{origin}/rest/v1/user_roles?select=user_id&role=eq.admin&limit=1',
                            headers=admin_headers, timeout=20)
    response.raise_for_status()
    admins = response.json()
    assert admins, 'No administrator available for enumeration check'
    response = requests.post(f'{origin}/rest/v1/rpc/has_role', headers=member_headers,
                             json={'_user_id': admins[0]['user_id'], '_role': 'admin'}, timeout=20)
    assert response.status_code == 200 and response.json() is False, 'Other administrator role exposed'
    response = requests.post(f'{origin}/rest/v1/rpc/has_role', headers=member_headers,
                             json={'_user_id': user_id, '_role': 'admin'}, timeout=20)
    assert response.status_code == 200 and response.json() is False, 'Own role lookup broken'
    response = requests.get(f'{origin}/rest/v1/game_submissions?id=eq.{submission_id}&select=file_path',
                            headers=member_headers, timeout=20)
    assert response.status_code == 200 and response.json()[0]['file_path'] == row['file_path'], 'Own file readback failed'
    print('Live checks passed: own submission/readback, cross-owner insert/update rejection, private role checks.')
finally:
    if user_id:
        response = requests.delete(f'{origin}/rest/v1/game_submissions?submitted_by=eq.{user_id}',
                                   headers=admin_headers, timeout=20)
        response.raise_for_status()
        response = requests.delete(f'{origin}/auth/v1/admin/users/{user_id}', headers=admin_headers, timeout=20)
        response.raise_for_status()
        print('Temporary security test account and submissions removed.')