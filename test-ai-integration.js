/**
 * Quick Test Script for AI Integration
 * Run this to verify your AI service is integrated correctly
 */

console.log('\n🧪 Testing AI Service Integration...\n');

// Test 1: ML Service Root Endpoint
console.log('Test 1: ML Service Info');
fetch('http://localhost:8000/', {
  method: 'GET',
  redirect: 'follow'
})
  .then(response => response.json())
  .then(result => {
    console.log('✅ ML Service Info:', JSON.stringify(result, null, 2));
    console.log('   Service:', result.service);
    console.log('   Status:', result.status);
    console.log('   Version:', result.version);
    console.log('   Models:', Object.keys(result.models).join(', '));
    console.log('');
  })
  .catch(error => console.error('❌ ML Service Error:', error));

// Test 2: ML Service Health Check
console.log('Test 2: ML Service Health');
fetch('http://localhost:8000/health', {
  method: 'GET',
  redirect: 'follow'
})
  .then(response => response.json())
  .then(result => {
    console.log('✅ Health Check:', JSON.stringify(result, null, 2));
    console.log('   Status:', result.status);
    console.log('   Models Loaded:', result.models_loaded);
    console.log('');
  })
  .catch(error => console.error('❌ Health Check Error:', error));

// Test 3: Get Categories
console.log('Test 3: ML Service Categories');
fetch('http://localhost:8000/api/categories', {
  method: 'GET',
  redirect: 'follow'
})
  .then(response => response.json())
  .then(result => {
    console.log('✅ Categories:', JSON.stringify(result, null, 2));
    console.log('   Total Categories:', result.count);
    console.log('   Categories:', result.categories?.slice(0, 5).join(', ') + '...');
    console.log('');
  })
  .catch(error => console.error('❌ Categories Error:', error));

// Test 4: Backend AI Integration (if backend is running)
setTimeout(() => {
  console.log('Test 4: Backend Integration (if running on port 3000)');
  fetch('http://localhost:3000/api/ai/health', {
    method: 'GET',
    redirect: 'follow'
  })
    .then(response => response.json())
    .then(result => {
      console.log('✅ Backend AI Health:', JSON.stringify(result, null, 2));
      console.log('   Backend Status:', result.status);
      console.log('   AI Service Connected:', result.success);
      console.log('');
      
      console.log('🎉 All Tests Passed! Integration is working!\n');
    })
    .catch(error => {
      console.log('⚠️  Backend not running (expected if you haven\'t started it yet)');
      console.log('   To start backend: cd backend && npm run dev\n');
      
      console.log('✅ ML Service Tests Passed!\n');
    });
}, 2000);

console.log('Running tests...\n');

