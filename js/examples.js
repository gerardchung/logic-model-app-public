/*  examples.js
    The example models (the same as the files in examples/).
    Kept as a script so the page also works when opened from a folder (file://).
    Made by: npm run build */
window.LM_EXAMPLES = {
  "after_school_support": {
    "title": "After School Support Programme",
    "nodes": [
      {
        "id": "p1",
        "column": "problem",
        "label": "Children from low-income families fall behind in school"
      },
      {
        "id": "p2",
        "column": "problem",
        "label": "Many have no quiet place to study and little help at home"
      },
      {
        "id": "i1",
        "column": "input",
        "label": "Trained tutors and volunteer mentors"
      },
      {
        "id": "i2",
        "column": "input",
        "label": "Social workers"
      },
      {
        "id": "i3",
        "column": "input",
        "label": "Foundation funding"
      },
      {
        "id": "i4",
        "column": "input",
        "label": "Study space at the community centre"
      },
      {
        "id": "i5",
        "column": "input",
        "label": "Partnership with local schools"
      },
      {
        "id": "a1",
        "column": "activity",
        "label": "Daily homework support sessions"
      },
      {
        "id": "a2",
        "column": "activity",
        "label": "Weekly one-to-one mentoring"
      },
      {
        "id": "a3",
        "column": "activity",
        "label": "Parent workshops on supporting learning"
      },
      {
        "id": "a4",
        "column": "activity",
        "label": "Case management for families in crisis"
      },
      {
        "id": "o1",
        "column": "output",
        "label": "No. of homework sessions held"
      },
      {
        "id": "o2",
        "column": "output",
        "label": "No. of children attending at least 80% of sessions"
      },
      {
        "id": "o3",
        "column": "output",
        "label": "No. of mentoring hours"
      },
      {
        "id": "o4",
        "column": "output",
        "label": "No. of parents attending workshops"
      },
      {
        "id": "o5",
        "column": "output",
        "label": "No. of families receiving case management"
      },
      {
        "id": "s1",
        "column": "short",
        "label": "Children complete their homework regularly"
      },
      {
        "id": "s2",
        "column": "short",
        "label": "Children feel more confident about learning"
      },
      {
        "id": "s3",
        "column": "short",
        "label": "Parents know how to support learning at home"
      },
      {
        "id": "m1",
        "column": "medium",
        "label": "Improved academic performance among the children"
      },
      {
        "id": "m2",
        "column": "medium",
        "label": "Families give steady support for learning"
      },
      {
        "id": "l1",
        "column": "long",
        "label": "Children stay in school and move on to further education"
      }
    ],
    "links": [
      {
        "from": "i1",
        "to": "a1"
      },
      {
        "from": "i3",
        "to": "a1"
      },
      {
        "from": "i4",
        "to": "a1"
      },
      {
        "from": "i1",
        "to": "a2"
      },
      {
        "from": "i2",
        "to": "a3"
      },
      {
        "from": "i4",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a4"
      },
      {
        "from": "i5",
        "to": "a4"
      },
      {
        "from": "a1",
        "to": "o1"
      },
      {
        "from": "a1",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o3"
      },
      {
        "from": "a3",
        "to": "o4"
      },
      {
        "from": "a4",
        "to": "o5"
      },
      {
        "from": "o1",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s2"
      },
      {
        "from": "o3",
        "to": "s2"
      },
      {
        "from": "o4",
        "to": "s3"
      },
      {
        "from": "o5",
        "to": "s3"
      },
      {
        "from": "s1",
        "to": "m1"
      },
      {
        "from": "s2",
        "to": "m1"
      },
      {
        "from": "s3",
        "to": "m2"
      },
      {
        "from": "m1",
        "to": "l1"
      },
      {
        "from": "m2",
        "to": "l1"
      }
    ],
    "externals": [
      {
        "id": "e1",
        "label": "Changes to school exams or curriculum"
      },
      {
        "id": "e2",
        "label": "Family financial crises"
      },
      {
        "id": "e3",
        "label": "School closures (e.g. during a pandemic)"
      }
    ]
  },
  "after_school_support_toc": {
    "title": "After School Support Programme",
    "nodes": [
      {
        "id": "p1",
        "column": "problem",
        "label": "Children from low-income families fall behind in school"
      },
      {
        "id": "p2",
        "column": "problem",
        "label": "Many have no quiet place to study and little help at home"
      },
      {
        "id": "i1",
        "column": "input",
        "label": "Trained tutors and volunteer mentors"
      },
      {
        "id": "i2",
        "column": "input",
        "label": "Social workers"
      },
      {
        "id": "i3",
        "column": "input",
        "label": "Foundation funding"
      },
      {
        "id": "i4",
        "column": "input",
        "label": "Study space at the community centre"
      },
      {
        "id": "i5",
        "column": "input",
        "label": "Partnership with local schools"
      },
      {
        "id": "a1",
        "column": "activity",
        "label": "Daily homework support sessions"
      },
      {
        "id": "a2",
        "column": "activity",
        "label": "Weekly one-to-one mentoring"
      },
      {
        "id": "a3",
        "column": "activity",
        "label": "Parent workshops on supporting learning"
      },
      {
        "id": "a4",
        "column": "activity",
        "label": "Case management for families in crisis"
      },
      {
        "id": "o1",
        "column": "output",
        "label": "No. of homework sessions held"
      },
      {
        "id": "o2",
        "column": "output",
        "label": "No. of children attending at least 80% of sessions"
      },
      {
        "id": "o3",
        "column": "output",
        "label": "No. of mentoring hours"
      },
      {
        "id": "o4",
        "column": "output",
        "label": "No. of parents attending workshops"
      },
      {
        "id": "o5",
        "column": "output",
        "label": "No. of families receiving case management"
      },
      {
        "id": "s1",
        "column": "short",
        "label": "Children complete their homework regularly"
      },
      {
        "id": "s2",
        "column": "short",
        "label": "Children feel more confident about learning"
      },
      {
        "id": "s3",
        "column": "short",
        "label": "Parents know how to support learning at home"
      },
      {
        "id": "m1",
        "column": "medium",
        "label": "Improved academic performance among the children"
      },
      {
        "id": "m2",
        "column": "medium",
        "label": "Families give steady support for learning"
      },
      {
        "id": "l1",
        "column": "long",
        "label": "Children stay in school and move on to further education"
      }
    ],
    "links": [
      {
        "from": "i1",
        "to": "a1"
      },
      {
        "from": "i3",
        "to": "a1"
      },
      {
        "from": "i4",
        "to": "a1"
      },
      {
        "from": "i1",
        "to": "a2"
      },
      {
        "from": "i2",
        "to": "a3"
      },
      {
        "from": "i4",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a4"
      },
      {
        "from": "i5",
        "to": "a4"
      },
      {
        "from": "a1",
        "to": "o1"
      },
      {
        "from": "a1",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o3"
      },
      {
        "from": "a3",
        "to": "o4"
      },
      {
        "from": "a4",
        "to": "o5"
      },
      {
        "from": "o1",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s2"
      },
      {
        "from": "o3",
        "to": "s2"
      },
      {
        "from": "o4",
        "to": "s3"
      },
      {
        "from": "o5",
        "to": "s3"
      },
      {
        "from": "s1",
        "to": "m1"
      },
      {
        "from": "s2",
        "to": "m1"
      },
      {
        "from": "s3",
        "to": "m2"
      },
      {
        "from": "m1",
        "to": "l1"
      },
      {
        "from": "m2",
        "to": "l1"
      }
    ],
    "externals": [
      {
        "id": "e1",
        "label": "Changes to school exams or curriculum"
      },
      {
        "id": "e2",
        "label": "Family financial crises"
      },
      {
        "id": "e3",
        "label": "School closures (e.g. during a pandemic)"
      }
    ],
    "toc": {
      "rationale": [
        {
          "id": "r1",
          "text": "Children who get steady help with schoolwork, and adults who believe in them, do better at school."
        },
        {
          "id": "r2",
          "from": "s2",
          "to": "m1",
          "text": "Children who feel confident about learning try harder and keep going when the work is hard."
        },
        {
          "id": "r3",
          "from": "s3",
          "to": "m2",
          "text": "Parents who know how to help are more likely to support learning at home."
        },
        {
          "id": "r4",
          "from": "m1",
          "to": "l1",
          "text": "Children who do well at school are more likely to stay in school and go further."
        }
      ],
      "assumptions": [
        {
          "id": "c1",
          "from": "i3",
          "to": "a1",
          "text": "The funding lasts for the whole school year."
        },
        {
          "id": "c2",
          "from": "a1",
          "to": "o2",
          "text": "Children can get to the community centre safely after school."
        },
        {
          "id": "c3",
          "from": "a2",
          "to": "o3",
          "text": "Mentors stay long enough to build a relationship with the child."
        },
        {
          "id": "c4",
          "from": "a3",
          "to": "o4",
          "text": "Workshops are held at times that working parents can attend."
        },
        {
          "id": "c5",
          "from": "o1",
          "to": "s1",
          "text": "The sessions cover the homework that the schools set."
        },
        {
          "id": "c6",
          "from": "o5",
          "to": "s3",
          "text": "Case management settles the crisis first, so parents have time for their children's learning."
        },
        {
          "id": "c7",
          "from": "s1",
          "to": "m1",
          "text": "Teachers mark the homework and give feedback."
        },
        {
          "id": "c8",
          "from": "m2",
          "to": "l1",
          "text": "Families can afford to keep their children in school."
        }
      ]
    }
  },
  "senior_befriending": {
    "title": "Senior Befriending Programme",
    "nodes": [
      {
        "id": "p1",
        "column": "problem",
        "label": "Seniors living alone are socially isolated and their psychosocial needs are not noticed"
      },
      {
        "id": "i1",
        "column": "input",
        "label": "Trained senior volunteers"
      },
      {
        "id": "i2",
        "column": "input",
        "label": "Programme staff"
      },
      {
        "id": "i3",
        "column": "input",
        "label": "3-year grant"
      },
      {
        "id": "i4",
        "column": "input",
        "label": "Arts materials"
      },
      {
        "id": "i5",
        "column": "input",
        "label": "Access to community partners"
      },
      {
        "id": "a1",
        "column": "activity",
        "label": "Weekly home visits"
      },
      {
        "id": "a2",
        "column": "activity",
        "label": "Arts-based engagement sessions"
      },
      {
        "id": "a3",
        "column": "activity",
        "label": "Identify seniors' psychosocial needs"
      },
      {
        "id": "a4",
        "column": "activity",
        "label": "Refer seniors to support services"
      },
      {
        "id": "o1",
        "column": "output",
        "label": "No. of home visits conducted"
      },
      {
        "id": "o2",
        "column": "output",
        "label": "No. of seniors reached"
      },
      {
        "id": "o3",
        "column": "output",
        "label": "No. of arts activities delivered"
      },
      {
        "id": "o4",
        "column": "output",
        "label": "No. of needs assessments done"
      },
      {
        "id": "o5",
        "column": "output",
        "label": "No. of referrals made"
      },
      {
        "id": "s1",
        "column": "short",
        "label": "Seniors have more social interaction and support"
      },
      {
        "id": "s2",
        "column": "short",
        "label": "Seniors' psychosocial needs are identified and supported"
      },
      {
        "id": "m1",
        "column": "medium",
        "label": "Seniors feel less lonely and more connected to their community"
      },
      {
        "id": "m2",
        "column": "medium",
        "label": "Seniors get the right help from community services"
      },
      {
        "id": "l1",
        "column": "long",
        "label": "Improved mental and social well-being of seniors in the community"
      }
    ],
    "links": [
      {
        "from": "i1",
        "to": "a1"
      },
      {
        "from": "i2",
        "to": "a1"
      },
      {
        "from": "i3",
        "to": "a1"
      },
      {
        "from": "i1",
        "to": "a2"
      },
      {
        "from": "i3",
        "to": "a2"
      },
      {
        "from": "i4",
        "to": "a2"
      },
      {
        "from": "i1",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a4"
      },
      {
        "from": "i5",
        "to": "a4"
      },
      {
        "from": "a1",
        "to": "o1"
      },
      {
        "from": "a1",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o3"
      },
      {
        "from": "a3",
        "to": "o4"
      },
      {
        "from": "a4",
        "to": "o5"
      },
      {
        "from": "o1",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s1"
      },
      {
        "from": "o3",
        "to": "s1"
      },
      {
        "from": "o4",
        "to": "s2"
      },
      {
        "from": "o5",
        "to": "s2"
      },
      {
        "from": "s1",
        "to": "m1"
      },
      {
        "from": "s2",
        "to": "m2"
      },
      {
        "from": "m1",
        "to": "l1"
      },
      {
        "from": "m2",
        "to": "l1"
      }
    ],
    "externals": [
      {
        "id": "e1",
        "label": "Seniors' health and mobility"
      },
      {
        "id": "e2",
        "label": "Waiting times at community support services"
      },
      {
        "id": "e3",
        "label": "Volunteer turnover"
      }
    ]
  },
  "senior_befriending_toc": {
    "title": "Senior Befriending Programme",
    "nodes": [
      {
        "id": "p1",
        "column": "problem",
        "label": "Seniors living alone are socially isolated and their psychosocial needs are not noticed"
      },
      {
        "id": "i1",
        "column": "input",
        "label": "Trained senior volunteers"
      },
      {
        "id": "i2",
        "column": "input",
        "label": "Programme staff"
      },
      {
        "id": "i3",
        "column": "input",
        "label": "3-year grant"
      },
      {
        "id": "i4",
        "column": "input",
        "label": "Arts materials"
      },
      {
        "id": "i5",
        "column": "input",
        "label": "Access to community partners"
      },
      {
        "id": "a1",
        "column": "activity",
        "label": "Weekly home visits"
      },
      {
        "id": "a2",
        "column": "activity",
        "label": "Arts-based engagement sessions"
      },
      {
        "id": "a3",
        "column": "activity",
        "label": "Identify seniors' psychosocial needs"
      },
      {
        "id": "a4",
        "column": "activity",
        "label": "Refer seniors to support services"
      },
      {
        "id": "o1",
        "column": "output",
        "label": "No. of home visits conducted"
      },
      {
        "id": "o2",
        "column": "output",
        "label": "No. of seniors reached"
      },
      {
        "id": "o3",
        "column": "output",
        "label": "No. of arts activities delivered"
      },
      {
        "id": "o4",
        "column": "output",
        "label": "No. of needs assessments done"
      },
      {
        "id": "o5",
        "column": "output",
        "label": "No. of referrals made"
      },
      {
        "id": "s1",
        "column": "short",
        "label": "Seniors have more social interaction and support"
      },
      {
        "id": "s2",
        "column": "short",
        "label": "Seniors' psychosocial needs are identified and supported"
      },
      {
        "id": "m1",
        "column": "medium",
        "label": "Seniors feel less lonely and more connected to their community"
      },
      {
        "id": "m2",
        "column": "medium",
        "label": "Seniors get the right help from community services"
      },
      {
        "id": "l1",
        "column": "long",
        "label": "Improved mental and social well-being of seniors in the community"
      }
    ],
    "links": [
      {
        "from": "i1",
        "to": "a1"
      },
      {
        "from": "i2",
        "to": "a1"
      },
      {
        "from": "i3",
        "to": "a1"
      },
      {
        "from": "i1",
        "to": "a2"
      },
      {
        "from": "i3",
        "to": "a2"
      },
      {
        "from": "i4",
        "to": "a2"
      },
      {
        "from": "i1",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a3"
      },
      {
        "from": "i2",
        "to": "a4"
      },
      {
        "from": "i5",
        "to": "a4"
      },
      {
        "from": "a1",
        "to": "o1"
      },
      {
        "from": "a1",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o2"
      },
      {
        "from": "a2",
        "to": "o3"
      },
      {
        "from": "a3",
        "to": "o4"
      },
      {
        "from": "a4",
        "to": "o5"
      },
      {
        "from": "o1",
        "to": "s1"
      },
      {
        "from": "o2",
        "to": "s1"
      },
      {
        "from": "o3",
        "to": "s1"
      },
      {
        "from": "o4",
        "to": "s2"
      },
      {
        "from": "o5",
        "to": "s2"
      },
      {
        "from": "s1",
        "to": "m1"
      },
      {
        "from": "s2",
        "to": "m2"
      },
      {
        "from": "m1",
        "to": "l1"
      },
      {
        "from": "m2",
        "to": "l1"
      }
    ],
    "externals": [
      {
        "id": "e1",
        "label": "Seniors' health and mobility"
      },
      {
        "id": "e2",
        "label": "Waiting times at community support services"
      },
      {
        "id": "e3",
        "label": "Volunteer turnover"
      }
    ],
    "toc": {
      "rationale": [
        {
          "id": "r1",
          "text": "Trusted volunteers of a similar age can reach seniors that formal services miss."
        },
        {
          "id": "r2",
          "from": "s1",
          "to": "m1",
          "text": "Social contact protects older people's mental health; isolation harms it."
        },
        {
          "id": "r3",
          "from": "s2",
          "to": "m2",
          "text": "Early help from community services stops small problems from becoming crises."
        },
        {
          "id": "r4",
          "from": "a3",
          "to": "o4",
          "text": "Volunteers who visit often notice changes that seniors do not report."
        }
      ],
      "assumptions": [
        {
          "id": "c1",
          "from": "i1",
          "to": "a1",
          "text": "Volunteers stay with the programme long enough to build trust."
        },
        {
          "id": "c2",
          "from": "a1",
          "to": "o2",
          "text": "Seniors agree to let volunteers visit them at home."
        },
        {
          "id": "c3",
          "from": "a2",
          "to": "o3",
          "text": "Seniors are well enough to join the arts sessions."
        },
        {
          "id": "c4",
          "from": "o1",
          "to": "s1",
          "text": "Visits are frequent and long enough for real conversations."
        },
        {
          "id": "c5",
          "from": "o4",
          "to": "s2",
          "text": "Volunteers are trained to notice signs of distress."
        },
        {
          "id": "c6",
          "from": "s1",
          "to": "m1",
          "text": "New friendships carry on between visits."
        },
        {
          "id": "c7",
          "from": "s2",
          "to": "m2",
          "text": "Seniors take up the services they are referred to."
        },
        {
          "id": "c8",
          "from": "m2",
          "to": "l1",
          "text": "Community services have places for the seniors referred to them."
        }
      ]
    }
  }
};
