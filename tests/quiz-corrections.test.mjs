import test from 'node:test';
import assert from 'node:assert/strict';
import {createQuizHarness} from './quiz-harness.mjs';

for (const region of ['germany','berlin']) {
  test('walk-up examiners own every correction and score a mistake once in '+region,()=>{
    const f=createQuizHarness(region);
    const {scope,state,effects}=f;
    const pools=scope.window.GermanySimulatorQuizCharacters.corrections[region];
    const seen=new Set();
    for(const [category,id] of [['civic','gisela-becker'],['grammar-b1','sabine-krueger'],
      ['grammar-b2','ruediger-schmidt'],['grammar-c1','dietmar-schulz'],
      ['traffic','klaus-dieter-wagner'],['technik','uwe-moeller']]){
      const topic=category.split('-')[0];
      f.npcs.length=0;
      const {actor}=f.knownActor(id);
      for(const row of pools[topic])for(const voiceOn of [true,false]){
        scope.nextVariant=(key,pool)=>{
          if(!key.startsWith('quiz-result-'))return pool[0];
          assert.equal(pool,pools[topic]);
          return row;
        };
        actor.x=115;actor.vx=14;actor.quizAsked=false;
        state.quizTimer=0;state.voiceOn=voiceOn;
        const q=f.seedQuestion(category);
        scope.updateQuizEncounters(.1);
        assert.equal(state.quizApproach,actor);
        for(let i=0;i<60&&!state.quizQuestion;i++)scope.advanceApproach(.1);
        assert.ok(actor.x<78);
        assert.equal(state.quizNpc,actor);
        const correct=state.quizCopy.choices[q.answer];
        scope.answerCitizenshipQuiz((q.answer+1)%4);
        scope.answerCitizenshipQuiz(q.answer);
        assert.equal(effects.points.length,1);
        assert.deepEqual(effects.points.pop(),{delta:-1,label:'FALSCH · RICHTIG: '+correct});
        assert.equal(effects.feedback.length,voiceOn?2:1);
        if(voiceOn){
          const [,line,,recording,,cue]=effects.feedback.shift();
          assert.equal(recording,'./assets/voices/quiz-wrong-answer.mp3');
          assert.equal(line,'Nein! Nein! Nein!');
          assert.equal(cue.subtitle,'No! No! No!');
          assert.equal(cue.family,'quiz-result');
          assert.equal(cue.ambient,false);
          assert.equal(cue.actor,undefined);
        }
        const [speaker,text,,clip,,options]=effects.feedback.pop();
        assert.ok(speaker.startsWith(actor.name));
        assert.equal(options.actor,actor);
        assert.equal(options.candidateVoiceId,actor.voiceId);
        assert.equal(clip,'');assert.equal(text,row.text);
        assert.equal(options.subtitle,row.english);
        assert.ok(row.english.length>20);
        seen.add(row.text);
      }
    }
    assert.equal(seen.size,15);
    assert.ok([...seen].some(line=>line.includes('Bürgergeldantrag')));
    assert.ok([...seen].some(line=>line.includes('schon hier')));
  });
}
